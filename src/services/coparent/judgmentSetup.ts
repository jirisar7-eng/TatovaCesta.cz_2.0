// Import nového rozsudku/dohody do CoParent prostoru — jediná logika
// pro přímý import v CoParentu i synchronizaci z Mého případu, aby se
// přepis aktuálních údajů a zachování historie chovaly všude stejně.

import { buildAgreementContent, custodyLabel, scheduleLabel } from './agreementText';
import { cleanChildName, displayChildName, projectChildName } from './childName';
import { generateCareEvents, generateScheduledHandovers, GENERATED_HANDOVER_NOTE_PREFIX } from '../care/careEventsFromJudgment';
import { createHash } from 'crypto';
import { moneyDecimal } from '../money';
import {
  childDedupeKey, eventDedupeKey, handoverDedupeKey, isUniqueViolation,
  normalizeDedupeText,
} from './dedupe';
import { CoParentError } from './dbHelpers';

/**
 * Import nového rozsudku/dohody do prostoru.
 *
 * Aktuální údaje se přepíšou novými (dítě, režim péče, rozvrh,
 * výživné, budoucí události péče), ale nic z historie se nemaže:
 * předchozí dohoda z importu a předchozí výživné přejdou do stavu
 * SUPERSEDED a zůstávají vidět v dohodách/výdajích jako historie
 * včetně toho, od kdy platily (text dohody nese „Platí od“).
 * Stejné dítě se aktualizuje, nezakládá se duplicitní záznam —
 * pozná se i podle staršího špatně uloženého jména s větou z výroku.
 */
export async function applyJudgmentSetupToSpace(client: any, spaceId: string, userId: string, data: any) {
  try {
    return await applyJudgmentSetupToSpaceInner(client, spaceId, userId, data);
  } catch (e: any) {
    // Souběžný import téhož rozsudku (dvojklik, dva rodiče naráz):
    // unikátní dedupeKey dítěte/předání/události nebo dohoda
    // [spaceId, title, version] skončí P2002. Není to chyba serveru,
    // transakce se celá vrátí a klient dostane pravdivé 409.
    if (isUniqueViolation(e)) {
      throw new CoParentError(
        'Rozsudek se právě importuje nebo už byl importován. Zkontrolujte aktuální údaje v prostoru.', 409);
    }
    throw e;
  }
}

async function applyJudgmentSetupToSpaceInner(client: any, spaceId: string, userId: string, data: any) {
  const p = client;
  const now = new Date();

  const clean = cleanChildName(data.childName || 'Dítě Novák');
  const firstName = clean.firstName || 'Dítě';
  const lastName = clean.lastName;
  const childNotes = [
    custodyLabel(data.custodyType) ? `Režim péče: ${custodyLabel(data.custodyType)}` : null,
    scheduleLabel(data.scheduleType) ? `Rozvrh: ${scheduleLabel(data.scheduleType)}` : null,
    data.evenWeek?.summary ? `Sudý týden: ${data.evenWeek.summary}` : null,
    data.oddWeek?.summary ? `Lichý týden: ${data.oddWeek.summary}` : null,
    data.court ? `Soud: ${data.court}` : null,
    data.caseNumber ? `Spisová značka: ${data.caseNumber}` : null,
    `Prázdniny: ${data.holidaysRule || 'není určeno'}`,
  ].filter(Boolean).join('. ');

  const childDelegate = p.coParentChild;
  const existingChildren = await childDelegate.findMany({ where: { spaceId } });
  const existingChild = (existingChildren || []).find((c: any) =>
    displayChildName(c) === clean.fullName
    || (normalizeDedupeText(c.firstName) === normalizeDedupeText(firstName)
      && normalizeDedupeText(c.lastName) === normalizeDedupeText(lastName)
      && (c.birthDate || null) === (data.childBirthDate || null))
    || (data.childBirthDate && c.birthDate === data.childBirthDate
      && cleanChildName(c.firstName).firstName === firstName));
  const child = existingChild
    ? await childDelegate.update({
        where: { id: existingChild.id },
        data: {
          firstName,
          lastName,
          birthDate: data.childBirthDate || existingChild.birthDate || null,
          notes: childNotes,
        },
      })
    : await childDelegate.create({
        data: {
          spaceId,
          firstName,
          lastName,
          birthDate: data.childBirthDate || null,
          notes: childNotes,
          dedupeKey: childDedupeKey(spaceId, firstName, lastName, data.childBirthDate || null),
        },
      });

  // Idempotence: opakovaný import téhož rozsudku nevytváří další
  // dohodu, výživné ani historii. Pozná se podle aktuální ACCEPTED
  // dohody se stejným názvem a obsahem.
  const agreementTitle = `Soudní rozsudek / Dohoda o péči - ${clean.fullName}${(data.effectiveDate || data.judgmentDate) ? ` (platí od ${data.effectiveDate || data.judgmentDate})` : ''}`;
  const agreementContent = buildAgreementContent(data);
  const currentAgreements = p.coParentAgreement?.findMany
    ? await p.coParentAgreement.findMany({ where: { spaceId, status: 'ACCEPTED' } }) : [];
  if ((currentAgreements || []).some((a: any) => a.title === agreementTitle && a.content === agreementContent)) {
    return { success: true, alreadyImported: true, child: projectChildName(child), handover: null, handoversCount: 0, childFullName: clean.fullName };
  }

  // Naplánovaná předání jen z rozvrhu (začátky a konce intervalů péče,
  // případně týdenní den a čas z výroku), jen do budoucna. Budoucí
  // generovaná předání ze starého rozvrhu se nahradí novými, ať se
  // nemíchají a neduplikují; ruční záznamy a minulost zůstávají.
  const handoverDelegate = p.coParentHandover;
  for (const notePrefix of [
    GENERATED_HANDOVER_NOTE_PREFIX,
    'Čas předání dle rozsudku',
    'Předání dle rozsudku',
  ]) {
    await handoverDelegate.deleteMany({
      where: {
        spaceId,
        status: 'SCHEDULED',
        confirmedByFather: false,
        confirmedByMother: false,
        scheduledAt: { gte: now },
        notes: { startsWith: notePrefix },
      },
    });
  }
  const generatedHandovers = generateScheduledHandovers(data, now, 60);
  const existingHandovers = handoverDelegate.findMany
    ? await handoverDelegate.findMany({ where: { spaceId, status: 'SCHEDULED', scheduledAt: { gte: now } } })
    : [];
  const existingTimes = new Set((existingHandovers || [])
    .filter((h: any) => String(h.notes || '').startsWith(GENERATED_HANDOVER_NOTE_PREFIX))
    .map((h: any) => new Date(h.scheduledAt).getTime()));
  // Ruční předání ve stejný čas na stejném místě nesmí import shodit
  // na unikátním dedupeKey (P2002 v transakci ruší celou transakci).
  const existingHandoverKeys = new Set((existingHandovers || []).map((h: any) =>
    handoverDedupeKey(spaceId, new Date(h.scheduledAt), h.location || '', h.status || 'SCHEDULED')));
  let handover: any = null;
  for (const generated of generatedHandovers) {
    if (existingTimes.has(generated.scheduledAt.getTime())) continue;
    const key = handoverDedupeKey(spaceId, generated.scheduledAt, generated.location, 'SCHEDULED');
    if (existingHandoverKeys.has(key)) continue;
    const created = await handoverDelegate.create({
      data: {
        spaceId,
        scheduledAt: generated.scheduledAt,
        location: generated.location,
        status: 'SCHEDULED',
        confirmedByFather: false,
        confirmedByMother: false,
        notes: generated.notes,
        dedupeKey: key,
      },
    });
    if (!handover) handover = created;
  }

  // Výživné: nové přepíše aktuální, předchozí zůstává v historii.
  // Když nový dokument částku neuvádí, starou nemažeme — extrakce ji
  // mohla minout a uživatel ji v náhledu nepotvrdil jako nulovou.
  const expenseDelegate = p.coParentExpense;
  const supersedeAlimony = async (titlePrefix: string) => {
    await expenseDelegate.updateMany({
      where: {
        spaceId,
        category: 'ALIMONY',
        status: { in: ['APPROVED', 'PENDING'] },
        title: { startsWith: titlePrefix },
      },
      data: { status: 'SUPERSEDED' },
    });
  };
  if (data.alimonyAmount && data.alimonyAmount > 0) {
    await supersedeAlimony('Měsíční výživné');
    await expenseDelegate.create({
      data: {
        spaceId,
        title: `Měsíční výživné na ${firstName} (${data.alimonyDueDate}. den v měsíci)`,
        amount: Number(data.alimonyAmount),
        amountDecimal: moneyDecimal(data.alimonyAmount),
        currency: 'CZK',
        category: 'ALIMONY',
        status: 'APPROVED',
        createdBy: userId,
      },
    });
  }

  if (data.alimonyDebtAmount && data.alimonyDebtAmount > 0) {
    await supersedeAlimony('Dlužné výživné');
    await expenseDelegate.create({
      data: {
        spaceId,
        title: `Dlužné výživné na ${firstName}${data.alimonyDebtPeriod ? ` za ${data.alimonyDebtPeriod}` : ''}${data.alimonyDebtDueDate ? ` (${data.alimonyDebtDueDate})` : ''}`,
        amount: Number(data.alimonyDebtAmount),
        amountDecimal: moneyDecimal(data.alimonyDebtAmount),
        currency: 'CZK',
        category: 'ALIMONY',
        status: 'PENDING',
        createdBy: userId,
      },
    });
  }

  // Dohoda: předchozí z importu do historie, nová je aktuálně platná.
  const agreementDelegate = p.coParentAgreement;
  await agreementDelegate.updateMany({
    where: { spaceId, status: 'ACCEPTED', title: { startsWith: 'Soudní rozsudek' } },
    data: { status: 'SUPERSEDED' },
  });
  await agreementDelegate.create({
    data: {
      spaceId,
      title: agreementTitle,
      content: agreementContent,
      status: 'ACCEPTED',
      version: 1,
      contentHash: createHash('sha256').update(agreementContent).digest('hex'),
      acceptedAt: new Date(),
    },
  });

  // Budoucí události péče ze starého rozvrhu nahradit novými, ať se
  // rozvrhy nemíchají a neduplikují. Minulé události zůstávají.
  const eventDelegate = p.coParentEvent;
  await eventDelegate.deleteMany({
    where: {
      spaceId,
      category: 'CARE',
      title: { startsWith: 'Péče (' },
      startDate: { gte: now },
    },
  });
  const existingEvents = eventDelegate.findMany
    ? await eventDelegate.findMany({ where: { spaceId, startDate: { gte: now } } }) : [];
  const existingEventKeys = new Set((existingEvents || []).map((e: any) =>
    eventDedupeKey(spaceId, e.title, new Date(e.startDate),
      e.endDate ? new Date(e.endDate) : null, e.category)));
  for (const event of generateCareEvents(data, now, 60)) {
    const key = eventDedupeKey(spaceId, event.title, event.startDate, event.endDate, event.category);
    if (existingEventKeys.has(key)) continue;
    existingEventKeys.add(key);
    await eventDelegate.create({
      data: {
        spaceId,
        title: event.title,
        description: event.description,
        startDate: event.startDate,
        endDate: event.endDate,
        category: event.category,
        dedupeKey: key,
      },
    });
  }

  return { success: true, child: projectChildName(child), handover, handoversCount: generatedHandovers.length, childFullName: clean.fullName };
}
