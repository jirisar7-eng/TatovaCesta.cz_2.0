import { getPrismaClient, isPrismaAvailable } from '../db/prisma';
import { registrRozsireniSubjekty } from '../data/registrRozsireni';
import { registrOdbornici, neovereneSeedJmena, opravyAdresPoraden } from '../data/registrOdbornici';
import {
  registrPruchodSubjekty,
  registrOpravySubjektu,
  type RegistrSeedSubjekt,
} from '../data/registr';
import { subjektDedupeKey } from '../utils/registrSubjektu';

// Synchronizace registru do DB při startu serveru (19. 12. 2026).
// Jeden zdroj pravdy: seed v src/data (rozšíření, odborníci, průchod
// z oficiálních seznamů) = fallback bez DB = obsah DB po synchronizaci.
// Chybějící subjekty se doplní jako VERIFIED hromadně (createMany),
// existujícím se doplní jen chybějící souřadnice a zdroj ověření —
// úpravy z administrace se nepřepisují. Výjimkou jsou výslovné opravy
// prokazatelně chybných adres/souřadnic (registr/opravy.json, opravy
// adres poraden). Nic se nemaže; starý neověřený seed se vrací do
// PENDING_VERIFICATION.

const toDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

interface SeedRow extends RegistrSeedSubjekt {}

const allSeedRows = (): SeedRow[] => [
  ...registrRozsireniSubjekty.map((s) => ({ ...s })),
  ...registrOdbornici.map((s) => ({
    ...s,
    sourceUrl: s.website,
    sourceCheckedAt: '2026-12-19',
  })),
  ...registrPruchodSubjekty,
];

export async function ensureRegistrRozsireniSubjekty(): Promise<{ created: string[] }> {
  const result = { created: [] as string[] };
  const prismaClient = isPrismaAvailable() ? getPrismaClient() : null;
  if (!prismaClient) return result;

  try {
    const seed = allSeedRows();
    const existing = await prismaClient.subjekt.findMany({
      select: {
        id: true, type: true, name: true, city: true,
        lat: true, lng: true, email: true, sourceUrl: true, status: true,
      },
    });
    const byKey = new Map<string, (typeof existing)[number]>();
    const usedEmails = new Set<string>();
    for (const row of existing) {
      const key = subjektDedupeKey(row);
      if (!byKey.has(key)) byKey.set(key, row);
      if (row.email) usedEmails.add(row.email.toLowerCase());
    }

    // 1) Chybějící subjekty hromadně. E-mail je v DB unikátní — při
    // kolizi (stejný kontakt více pracovišť) se e-mail vynechá,
    // subjekt se přesto založí.
    const toCreate: any[] = [];
    const seenSeedKeys = new Set<string>();
    for (const s of seed) {
      const key = subjektDedupeKey(s);
      if (seenSeedKeys.has(key)) continue;
      seenSeedKeys.add(key);
      if (byKey.has(key)) continue;
      let email = s.email || null;
      if (email && usedEmails.has(email.toLowerCase())) email = null;
      if (email) usedEmails.add(email.toLowerCase());
      toCreate.push({
        type: s.type as any,
        name: s.name,
        titleBefore: s.titleBefore || null,
        position: s.position || null,
        institution: s.institution || null,
        city: s.city,
        region: s.region,
        address: s.address || null,
        lat: s.lat ?? null,
        lng: s.lng ?? null,
        phone: s.phone || null,
        email,
        website: s.website || null,
        sourceUrl: s.sourceUrl || null,
        sourceCheckedAt: toDate(s.sourceCheckedAt),
        isVerified: true,
        status: 'VERIFIED',
      });
      result.created.push(s.name);
    }
    for (let i = 0; i < toCreate.length; i += 500) {
      await prismaClient.subjekt.createMany({ data: toCreate.slice(i, i + 500) });
    }
    if (result.created.length) {
      console.log(`[SubjektySync] Registr doplněn o ${result.created.length} subjektů z oficiálních seznamů.`);
    }

    // 2) Existujícím doplnit jen chybějící souřadnice/zdroj.
    let doplneno = 0;
    for (const s of seed) {
      const row = byKey.get(subjektDedupeKey(s));
      if (!row) continue;
      const data: any = {};
      if ((row.lat == null || row.lng == null) && s.lat != null && s.lng != null) {
        data.lat = s.lat;
        data.lng = s.lng;
      }
      if (!row.sourceUrl && s.sourceUrl) {
        data.sourceUrl = s.sourceUrl;
        data.sourceCheckedAt = toDate(s.sourceCheckedAt);
      }
      if (Object.keys(data).length) {
        await prismaClient.subjekt.update({ where: { id: row.id }, data });
        doplneno += 1;
      }
    }
    if (doplneno) console.log(`[SubjektySync] Doplněny souřadnice/zdroj u ${doplneno} subjektů.`);

    // 3) Pracovníci ze seedu a oprav (vedoucí OSPOD, předsedové
    // soudů, vedení státních zastupitelství, ředitelé a vedoucí
    // zařízení) — jen chybějící, podle jména u subjektu.
    const subjectsNow = await prismaClient.subjekt.findMany({
      select: { id: true, type: true, name: true, city: true },
    });
    const idByKey = new Map<string, string>();
    for (const row of subjectsNow) {
      const key = subjektDedupeKey(row);
      if (!idByKey.has(key)) idByKey.set(key, row.id);
    }
    const existingWorkers = await prismaClient.pracovnik.findMany({
      select: { subjektId: true, jmeno: true },
    });
    const workerKeys = new Set(
      existingWorkers.map((w) => `${w.subjektId}|${w.jmeno.toLowerCase()}`),
    );
    const workersToCreate: any[] = [];
    const collectWorkers = (rows: { type: string; name: string; city: string; pracovnici?: any[] }[]) => {
      for (const s of rows) {
        const subjektId = idByKey.get(subjektDedupeKey(s));
        if (!subjektId) continue;
        for (const p of s.pracovnici || []) {
          const key = `${subjektId}|${p.jmeno.toLowerCase()}`;
          if (workerKeys.has(key)) continue;
          workerKeys.add(key);
          workersToCreate.push({
            jmeno: p.jmeno,
            pozice: p.pozice || null,
            telefon: p.telefon || null,
            email: p.email || null,
            sourceUrl: p.sourceUrl || null,
            sourceCheckedAt: toDate(p.sourceCheckedAt),
            subjektId,
            status: 'APPROVED',
          });
        }
      }
    };
    collectWorkers(seed);
    collectWorkers(registrOpravySubjektu);
    for (let i = 0; i < workersToCreate.length; i += 500) {
      await prismaClient.pracovnik.createMany({ data: workersToCreate.slice(i, i + 500) });
    }
    if (workersToCreate.length) {
      console.log(`[SubjektySync] Doplněno ${workersToCreate.length} pracovníků z oficiálních zdrojů.`);
    }

    // 4) Výslovné opravy prokazatelně chybných adres a souřadnic
    // (soudy podle justice.cz/ARES, OSPOD podle RÚIAN).
    let opraveno = 0;
    for (const oprava of registrOpravySubjektu) {
      const id = idByKey.get(subjektDedupeKey(oprava));
      if (!id) continue;
      const { type: _t, name: _n, city: _c, newName, newCity, pracovnici: _p, sourceCheckedAt, ...rest } = oprava as any;
      const data: any = { ...rest };
      if (newName) data.name = newName;
      if (newCity) data.city = newCity;
      if (sourceCheckedAt) data.sourceCheckedAt = toDate(sourceCheckedAt);
      // E-mail je unikátní: kolize s jiným subjektem nesmí shodit sync.
      if (data.email) {
        const clash = existing.find(
          (r) => r.id !== id && r.email && r.email.toLowerCase() === String(data.email).toLowerCase(),
        );
        if (clash) delete data.email;
      }
      if (Object.keys(data).length) {
        try {
          await prismaClient.subjekt.update({ where: { id }, data });
          opraveno += 1;
        } catch (err) {
          console.warn('[SubjektySync] Oprava subjektu selhala:', oprava.name, err);
        }
      }
    }
    if (opraveno) console.log(`[SubjektySync] Opraveny adresy/souřadnice u ${opraveno} subjektů.`);

    // 5) Starý neověřený seed: stáhnout falešné VERIFIED (nic se nemaže).
    for (const [type, names] of Object.entries(neovereneSeedJmena)) {
      await prismaClient.subjekt.updateMany({
        where: { type: type as any, name: { in: names }, status: 'VERIFIED' },
        data: { isVerified: false, status: 'PENDING_VERIFICATION' },
      });
    }

    // 6) Opravy adres skutečných poraden podle oficiálních webů.
    for (const oprava of opravyAdresPoraden) {
      const row = subjectsNow.find(
        (r) => r.type === 'PORADNA_CHARITA' && r.name === oprava.name,
      );
      if (!row) continue;
      await prismaClient.subjekt.update({
        where: { id: row.id },
        data: {
          address: oprava.address,
          lat: oprava.lat,
          lng: oprava.lng,
          ...('phone' in oprava && oprava.phone ? { phone: oprava.phone } : {}),
          ...('email' in oprava && oprava.email ? { email: oprava.email } : {}),
          ...('website' in oprava && oprava.website ? { website: oprava.website } : {}),
          isVerified: true,
          status: 'VERIFIED',
        },
      });
    }
  } catch (err) {
    console.warn('[SubjektySync] Synchronizace registru selhala:', err);
  }

  return result;
}
