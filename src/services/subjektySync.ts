import { getPrismaClient, isPrismaAvailable } from '../db/prisma';
import { registrRozsireniSubjekty } from '../data/registrRozsireni';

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
  return result;
}
