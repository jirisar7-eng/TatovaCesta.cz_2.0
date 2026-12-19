-- Systematický průchod registrem (19. 12. 2026): nové kategorie
-- z oficiálních seznamů (MPSV registr poskytovatelů sociálních
-- služeb, rejstřík škol a školských zařízení MŠMT, Probační a
-- mediační služba) a pole pro zdroj ověření subjektu i pracovníka.
-- Jen přidání hodnot enumu a sloupců, žádná data se nemaží.
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'INTERVENCNI_CENTRUM';
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'KRIZOVE_CENTRUM';
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'AZYLOVY_DUM';
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'PEDAGOGICKO_PSYCHOLOGICKA_PORADNA';
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'STREDISKO_VYCHOVNE_PECE';
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'DETSKY_DOMOV';
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'SOCIALNE_AKTIVIZACNI_SLUZBA';
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'PROBACNI_STREDISKO';
ALTER TABLE "Subjekt" ADD COLUMN IF NOT EXISTS "sourceUrl" TEXT;
ALTER TABLE "Subjekt" ADD COLUMN IF NOT EXISTS "sourceCheckedAt" TIMESTAMP(3);
ALTER TABLE "Pracovnik" ADD COLUMN IF NOT EXISTS "sourceUrl" TEXT;
ALTER TABLE "Pracovnik" ADD COLUMN IF NOT EXISTS "sourceCheckedAt" TIMESTAMP(3);
