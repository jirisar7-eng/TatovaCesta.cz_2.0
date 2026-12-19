import { getPrismaClient, isPrismaAvailable } from '../db/prisma';
import { registrRozsireniSubjekty } from '../data/registrRozsireni';
import { registrOdbornici, neovereneSeedJmena, opravyAdresPoraden } from '../data/registrOdbornici';

// Rozšíření registru subjektů (19. 12. 2026): policie, státní
// zastupitelství a celostátní instituce z src/data/registrRozsireni.ts
// (názvy a adresy ověřené přes ARES). Synchronizace běží při startu
// serveru stejně jako ensurePublishedSeedStudies: chybějící subjekt
// doplní jako VERIFIED, existující (i upravený z administrace) nechá
// být — nic nepřepisuje a nemaže.

export async function ensureRegistrRozsireniSubjekty(): Promise<{ created: string[] }> {
  const result = { created: [] as string[] };
  const prismaClient = isPrismaAvailable() ? getPrismaClient() : null;
  if (!prismaClient) return result;

  for (const seed of registrRozsireniSubjekty) {
    try {
      const existing = await prismaClient.subjekt.findFirst({
        where: { type: seed.type as any, name: seed.name },
        select: { id: true },
      });
      if (existing) continue;
      await prismaClient.subjekt.create({
        data: {
          type: seed.type as any,
          name: seed.name,
          position: seed.position,
          institution: seed.institution,
          city: seed.city,
          region: seed.region,
          address: seed.address,
          website: seed.website,
          isVerified: true,
          status: 'VERIFIED',
        },
      });
      result.created.push(seed.name);
    } catch (err) {
      console.warn(`[SubjektySync] Prisma sync error pro ${seed.name}:`, err);
    }
  }

  if (result.created.length) {
    console.log(`[SubjektySync] Registr rozšířen o ${result.created.length} subjektů (policie, státní zastupitelství, instituce).`);
  }

  // Ověření odborníci (znalci, advokáti, poradny) se souřadnicemi
  // pro mapu; chybějící doplnit, existujícím doplnit jen souřadnice.
  for (const seed of registrOdbornici) {
    try {
      const existing = await prismaClient.subjekt.findFirst({
        where: { type: seed.type as any, name: seed.name },
        select: { id: true, lat: true, lng: true },
      });
      if (!existing) {
        await prismaClient.subjekt.create({
          data: {
            type: seed.type as any,
            name: seed.name,
            titleBefore: seed.titleBefore || null,
            position: seed.position,
            institution: seed.institution,
            city: seed.city,
            region: seed.region,
            address: seed.address,
            lat: seed.lat,
            lng: seed.lng,
            phone: seed.phone || null,
            email: seed.email || null,
            website: seed.website,
            isVerified: true,
            status: 'VERIFIED',
          },
        });
        result.created.push(seed.name);
      } else if (existing.lat == null || existing.lng == null) {
        await prismaClient.subjekt.update({
          where: { id: existing.id },
          data: { lat: seed.lat, lng: seed.lng },
        });
      }
    } catch (err) {
      console.warn(`[SubjektySync] Prisma sync error pro ${seed.name}:`, err);
    }
  }

  // Starý neověřený seed: stáhnout falešné VERIFIED (nic se nemaže).
  for (const [type, names] of Object.entries(neovereneSeedJmena)) {
    try {
      await prismaClient.subjekt.updateMany({
        where: { type: type as any, name: { in: names }, status: 'VERIFIED' },
        data: { isVerified: false, status: 'PENDING_VERIFICATION' },
      });
    } catch (err) {
      console.warn(`[SubjektySync] Stažení ověření ${type} selhalo:`, err);
    }
  }

  // Opravy adres skutečných poraden podle oficiálních webů + souřadnice.
  for (const oprava of opravyAdresPoraden) {
    try {
      const existing = await prismaClient.subjekt.findFirst({
        where: { type: 'PORADNA_CHARITA' as any, name: oprava.name },
        select: { id: true },
      });
      if (!existing) continue;
      await prismaClient.subjekt.update({
        where: { id: existing.id },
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
    } catch (err) {
      console.warn(`[SubjektySync] Oprava adresy ${oprava.name} selhala:`, err);
    }
  }

  return result;
}
