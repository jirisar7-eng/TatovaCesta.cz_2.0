import { prisma, isPrismaAvailable } from '../lib/prisma';
import {
  CoParentService, CoParentError, stripSensitive, PUBLIC_USER_SELECT,
} from './coparentService';
import { notifyCoParentOthers, coparentContentPush } from './pushEvents';
import { safeAuditDetails } from './coparent/dbHelpers';
import {
  childDedupeKey, eventDedupeKey, dailyUpdateDedupeKey, handoverDedupeKey, isUniqueViolation,
} from './coparent/dedupe';

// Sdílení obsahu mezi oběma rodiči (19. 12. 2026):
// Děti, kalendář, předání, věci, denní záznamy a dokumenty dřív šly v UI
// jen zobrazit (vznikly nanejvýš importem rozsudku) a deník předávání se
// ukládal do osobních incidentů, takže ho druhý rodič nikdy neviděl.
// Tady jsou zápisy přímo do sdíleného prostoru; každá operace ověřuje
// členství, takže obsah vidí oba rodiče a nikdo cizí.

function requireDb() {
  const p: any = prisma;
  if (!isPrismaAvailable() || !p) throw new CoParentError('Databáze není dostupná.', 503);
  return p;
}

function delegate(p: any, name: string) {
  const d = p?.[name];
  if (!d) throw new CoParentError(`Prisma model ${name} není dostupný.`, 503);
  return d;
}

async function audit(p: any, spaceId: string, userId: string, action: string, entity: string, entityId: string | null, _details?: string) {
  const d = p?.coParentAuditLog;
  if (!d) return;
  await d.create({ data: { spaceId, userId, action, entity, entityId, details: safeAuditDetails(action, entity) } });
}

function text(value: unknown, max: number): string {
  return String(value ?? '').trim().slice(0, max);
}

function parseDate(value: unknown, label: string): Date {
  const d = new Date(String(value || ''));
  if (Number.isNaN(d.getTime())) throw new CoParentError(`Neplatné datum: ${label}.`, 400);
  return d;
}

export const COPARENT_EVENT_CATEGORIES = ['CARE', 'SCHOOL', 'DOCTOR', 'HANDOVER', 'OTHER'] as const;
export const COPARENT_HANDOVER_STATUSES = ['SCHEDULED', 'COMPLETED', 'DELAYED', 'CANCELLED', 'DISPUTED'] as const;
export const COPARENT_MOODS = ['HAPPY', 'CALM', 'TIRED', 'SAD', 'ANGRY'] as const;

export class CoParentSharingService {
  /**
   * Čekající pozvánky prostoru včetně kódu — jen pro ověřeného člena
   * (assertMember). Kód musí být v UI vidět, jinak ho zvoucí nemůže
   * předat, když e-mail nedorazí (Jiří 19. 12. 2026).
   */
  public static async listPendingInvites(spaceId: string, userId: string) {
    const p = requireDb();
    // Pozvánky včetně kódu spravuje jen rodič, ne mediátor/advokát.
    await CoParentService.assertParent(spaceId, userId);
    const invites = await delegate(p, 'coParentInvite').findMany({
      where: { spaceId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });
    const now = new Date();
    return stripSensitive((invites || [])
      .filter((inv: any) => new Date(inv.expiresAt) > now)
      .map((inv: any) => ({
        id: inv.id, email: inv.email, role: inv.role,
        invitedBy: inv.invitedBy,
        expiresAt: inv.expiresAt, createdAt: inv.createdAt,
      })));
  }

  /** Zneplatnění čekající pozvánky členem prostoru. */
  public static async revokeInvite(spaceId: string, userId: string, inviteId: string) {
    const p = requireDb();
    await CoParentService.assertParent(spaceId, userId);
    const inviteDelegate = delegate(p, 'coParentInvite');
    const invite = await inviteDelegate.findUnique({ where: { id: inviteId } });
    if (!invite || invite.spaceId !== spaceId) throw new CoParentError('Pozvánka nenalezena.', 404);
    if (invite.status !== 'PENDING') throw new CoParentError('Tato pozvánka už nečeká na přijetí.', 409);
    const claim = await inviteDelegate.updateMany({ where: { id: inviteId, status: 'PENDING' }, data: { status: 'REVOKED' } });
    if (claim.count !== 1) throw new CoParentError('Tato pozvánka už nečeká na přijetí.', 409);
    const updated = { ...invite, status: 'REVOKED' };
    await audit(p, spaceId, userId, 'INVITE_REVOKED', 'CoParentInvite', inviteId,
      `Zneplatněna pozvánka pro ${invite.email}.`);
    return stripSensitive({ id: updated.id, status: updated.status });
  }

  /**
   * Znovu poslat pozvánku: starý kód zneplatní a vydá nový (stejný e-mail
   * i role), zobrazí ho zvoucímu a pošle e-mailem. Platný je vždy jen
   * nejnovější kód; stav odeslání e-mailu se vrací pravdivě.
   */
  public static async resendInvite(
    spaceId: string, userId: string, inviteId: string,
    deps: { sendEmail?: Parameters<typeof CoParentService.createInvite>[4]['sendEmail'] } = {},
  ) {
    const p = requireDb();
    await CoParentService.assertParent(spaceId, userId);
    const invite = await delegate(p, 'coParentInvite').findUnique({ where: { id: inviteId } });
    if (!invite || invite.spaceId !== spaceId) throw new CoParentError('Pozvánka nenalezena.', 404);
    if (invite.status !== 'PENDING') throw new CoParentError('Tato pozvánka už nečeká na přijetí.', 409);
    // createInvite zneplatní předchozí čekající pozvánky pro stejný e-mail
    // (tedy i tuto), vydá nový kód a pošle pozvánkový e-mail.
    const created: any = await CoParentService.createInvite(
      spaceId, userId, invite.email, invite.role, deps,
    );
    await audit(p, spaceId, userId, 'INVITE_RESENT', 'CoParentInvite', created.id,
      `Pozvánka pro ${invite.email} odeslána znovu s novým kódem; starý kód zneplatněn.`);
    return created;
  }

  /**
   * Odebrání člena: vlastník prostoru může odebrat druhého rodiče/člena,
   * člen může odejít sám. Vlastníka odebrat nejde (prostor by osiřel).
   */
  public static async removeMember(spaceId: string, actorId: string, targetUserId: string) {
    const p = requireDb();
    const space = await CoParentService.assertMember(spaceId, actorId);
    if (!targetUserId) throw new CoParentError('Chybí člen k odebrání.', 400);
    if (targetUserId === space.ownerId) {
      throw new CoParentError('Vlastníka prostoru nelze odebrat.', 400);
    }
    if (actorId !== targetUserId) {
      // Správa členů je jen pro rodiče a v rámci nich jen pro vlastníka;
      // sami prostor opustit může každý člen vč. mediátora/advokáta.
      await CoParentService.assertParent(spaceId, actorId);
      if (actorId !== space.ownerId) {
        throw new CoParentError('Odebrat jiného člena může jen vlastník prostoru; sami můžete prostor opustit.', 403);
      }
    }
    const memberDelegate = delegate(p, 'coParentMember');
    const member = await memberDelegate.findFirst({ where: { spaceId, userId: targetUserId } });
    if (!member) throw new CoParentError('Tento uživatel není členem prostoru.', 404);
    await memberDelegate.delete({ where: { id: member.id } });
    await audit(p, spaceId, actorId,
      actorId === targetUserId ? 'MEMBER_LEFT' : 'MEMBER_REMOVED',
      'CoParentMember', member.id,
      actorId === targetUserId ? 'Člen opustil prostor.' : 'Vlastník odebral člena z prostoru.');
    return { success: true, removedUserId: targetUserId };
  }

  public static async addChild(spaceId: string, userId: string, data: any) {
    const p = requireDb();
    const firstName = text(data?.firstName, 100);
    const lastName = text(data?.lastName, 100);
    if (!firstName || !lastName) throw new CoParentError('Dítě musí mít jméno i příjmení.', 400);
    const birthDate = text(data?.birthDate, 20) || null;
    if (birthDate && !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
      throw new CoParentError('Datum narození zadejte ve tvaru RRRR-MM-DD.', 400);
    }
    await CoParentService.assertParent(spaceId, userId);
    let child;
    try {
      child = await delegate(p, 'coParentChild').create({
        data: {
          spaceId, firstName, lastName, birthDate,
          notes: text(data?.notes, 2000) || null,
          dedupeKey: childDedupeKey(spaceId, firstName, lastName, birthDate),
        },
      });
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new CoParentError('Stejné dítě už je v prostoru zaznamenané.', 409);
      }
      throw e;
    }
    await audit(p, spaceId, userId, 'CHILD_ADDED', 'CoParentChild', child.id,
      `Přidáno dítě ${firstName} ${lastName}.`);
    void notifyCoParentOthers(spaceId, userId, coparentContentPush('dítě do prostoru'));
    return stripSensitive(child);
  }

  public static async createEvent(spaceId: string, userId: string, data: any) {
    const p = requireDb();
    const title = text(data?.title, 300);
    if (!title) throw new CoParentError('Událost musí mít název.', 400);
    const startDate = parseDate(data?.startDate, 'začátek události');
    const endDate = data?.endDate ? parseDate(data.endDate, 'konec události') : null;
    if (endDate && endDate < startDate) throw new CoParentError('Konec události nesmí být před začátkem.', 400);
    const category = (COPARENT_EVENT_CATEGORIES as readonly string[]).includes(data?.category)
      ? data.category : 'CARE';
    await CoParentService.assertParent(spaceId, userId);
    let event;
    try {
      event = await delegate(p, 'coParentEvent').create({
        data: {
          spaceId, title, description: text(data?.description, 5000) || null,
          startDate, endDate, category,
          dedupeKey: eventDedupeKey(spaceId, title, startDate, endDate, category),
        },
      });
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new CoParentError('Stejná událost už je v kalendáři zaznamenaná.', 409);
      }
      throw e;
    }
    await audit(p, spaceId, userId, 'EVENT_CREATED', 'CoParentEvent', event.id,
      `Přidána událost do kalendáře: ${title}.`);
    void notifyCoParentOthers(spaceId, userId, coparentContentPush('událost do kalendáře'));
    return stripSensitive(event);
  }

  /**
   * Záznam předání přímo do sdíleného prostoru — vidí ho oba rodiče.
   * (Dřív se ukládal do osobních incidentů autora.)
   */
  public static async createHandover(spaceId: string, userId: string, data: any) {
    const p = requireDb();
    const scheduledAt = parseDate(data?.scheduledAt, 'datum a čas předání');
    const location = text(data?.location, 300);
    if (!location) throw new CoParentError('U předání uveďte místo.', 400);
    const status = (COPARENT_HANDOVER_STATUSES as readonly string[]).includes(data?.status)
      ? data.status : 'SCHEDULED';
    await CoParentService.assertParent(spaceId, userId);
    if (status === 'SCHEDULED' && scheduledAt <= new Date()) {
      throw new CoParentError('Naplánované předání nesmí být v minulosti.', 400);
    }
    const handoverDelegate = delegate(p, 'coParentHandover');
    if (handoverDelegate.findFirst) {
      const duplicate = await handoverDelegate.findFirst({
        where: { spaceId, scheduledAt, location, status },
      });
      if (duplicate) throw new CoParentError('Stejné předání už je v prostoru zaznamenané.', 409);
    }
    // Idempotence proti souběhu: unikátní dedupeKey v DB, ne jen findFirst.
    const dedupeKey = handoverDedupeKey(spaceId, scheduledAt, location, status);
    let handover;
    try {
      handover = await handoverDelegate.create({
        data: { spaceId, scheduledAt, location, status, dedupeKey, notes: text(data?.notes, 5000) || null },
      });
    } catch (e: any) {
      if (e?.code === 'P2002') throw new CoParentError('Stejné předání už je v prostoru zaznamenané.', 409);
      throw e;
    }
    await audit(p, spaceId, userId, 'HANDOVER_CREATED', 'CoParentHandover', handover.id,
      `Zaznamenáno předání (${status}) na místě: ${location}.`);
    void notifyCoParentOthers(spaceId, userId, coparentContentPush('záznam předání'));
    return stripSensitive(handover);
  }

  public static async createItem(spaceId: string, userId: string, data: any) {
    const p = requireDb();
    const name = text(data?.name, 300);
    if (!name) throw new CoParentError('Věc musí mít název.', 400);
    const space = await CoParentService.assertParent(spaceId, userId);
    const holderId = text(data?.holderId, 100) || userId;
    if (holderId !== space.ownerId) {
      const holder = await delegate(p, 'coParentMember').findFirst({
        where: { spaceId, userId: holderId },
      });
      if (!holder) throw new CoParentError('Věc může mít u sebe jen člen prostoru.', 400);
    }
    const item = await delegate(p, 'coParentItem').create({
      data: { spaceId, name, holderId, location: text(data?.location, 300) || null },
    });
    await audit(p, spaceId, userId, 'ITEM_CREATED', 'CoParentItem', item.id,
      `Evidována věc dítěte: ${name}.`);
    void notifyCoParentOthers(spaceId, userId, coparentContentPush('věc dítěte'));
    return stripSensitive(item);
  }

  public static async createDailyUpdate(spaceId: string, userId: string, data: any) {
    const p = requireDb();
    const childId = text(data?.childId, 100);
    if (!childId) throw new CoParentError('Vyberte dítě pro denní záznam.', 400);
    const mood = (COPARENT_MOODS as readonly string[]).includes(data?.mood) ? data.mood : 'CALM';
    const healthNotes = text(data?.healthNotes, 5000) || null;
    const schoolNotes = text(data?.schoolNotes, 5000) || null;
    if (!healthNotes && !schoolNotes) {
      throw new CoParentError('Denní záznam musí mít poznámku o zdraví nebo škole.', 400);
    }
    await CoParentService.assertParent(spaceId, userId);
    const child = await delegate(p, 'coParentChild').findUnique({ where: { id: childId } });
    if (!child || child.spaceId !== spaceId) {
      throw new CoParentError('Dítě nepatří do tohoto prostoru.', 400);
    }
    const date = data?.date ? parseDate(data.date, 'datum záznamu') : new Date();
    let update;
    try {
      update = await delegate(p, 'coParentDailyUpdate').create({
        data: {
          spaceId, childId, mood, healthNotes, schoolNotes, date,
          dedupeKey: dailyUpdateDedupeKey(spaceId, childId, date, mood, healthNotes, schoolNotes),
        },
      });
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new CoParentError('Stejný denní záznam už je v prostoru zaznamenaný.', 409);
      }
      throw e;
    }
    await audit(p, spaceId, userId, 'DAILY_UPDATE_CREATED', 'CoParentDailyUpdate', update.id,
      'Přidán denní záznam o dítěti.');
    void notifyCoParentOthers(spaceId, userId, coparentContentPush('denní záznam o dítěti'));
    return stripSensitive(update);
  }

  /**
   * Dokument sdílený odkazem (https). Soubor samotný se sem nenahrává —
   * odkaz míří na úložiště, které si rodiče zvolí; v prostoru je vidět
   * název, kategorie a odkaz pro oba.
   */
  public static async createDocument(spaceId: string, userId: string, data: any) {
    const p = requireDb();
    const title = text(data?.title, 300);
    if (!title) throw new CoParentError('Dokument musí mít název.', 400);
    const fileUrl = text(data?.fileUrl, 2000) || null;
    if (fileUrl) {
      let parsed: URL;
      try { parsed = new URL(fileUrl); } catch {
        throw new CoParentError('Odkaz na dokument není platná adresa.', 400);
      }
      if (parsed.protocol !== 'https:') {
        throw new CoParentError('Odkaz na dokument musí začínat https://.', 400);
      }
    }
    await CoParentService.assertParent(spaceId, userId);
    const document = await delegate(p, 'coParentDocument').create({
      data: {
        spaceId, title, fileUrl,
        category: text(data?.category, 50) || 'OTHER',
        uploadedBy: userId,
      },
    });
    await audit(p, spaceId, userId, 'DOCUMENT_SHARED', 'CoParentDocument', document.id,
      `Sdílen dokument: ${title}.`);
    void notifyCoParentOthers(spaceId, userId, coparentContentPush('dokument'));
    return stripSensitive(document);
  }

  /** Členové prostoru pro výběry v UI (veřejná projekce). */
  public static async memberOptions(spaceId: string, userId: string) {
    const members = await CoParentService.getMembers(spaceId, userId);
    return (members as any[]).map((m) => ({
      userId: m.userId, role: m.role,
      name: m.user?.name || 'Rodič', email: m.user?.email || '',
    }));
  }
}

export { PUBLIC_USER_SELECT };
