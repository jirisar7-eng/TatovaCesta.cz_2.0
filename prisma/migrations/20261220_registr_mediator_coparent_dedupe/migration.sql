-- Registr: zapsaný mediátor jako samostatný typ subjektu (dřív se
-- schovával pod PORADNA_CHARITA „Poradny & Mediátoři“). Hodnota se
-- v této migraci nikde nepoužívá, jen přidává do enumu.
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'MEDIATOR';

-- CoParent duplicity: obsahový dedupeKey s unikátním indexem pro
-- dítě, událost a denní záznam (stejný vzor jako předání).
-- Existující řádky zůstávají NULL, nic se nemaže ani neslučuje.
ALTER TABLE "CoParentChild" ADD COLUMN "dedupeKey" TEXT;
CREATE UNIQUE INDEX "CoParentChild_dedupeKey_key" ON "CoParentChild"("dedupeKey");
ALTER TABLE "CoParentEvent" ADD COLUMN "dedupeKey" TEXT;
CREATE UNIQUE INDEX "CoParentEvent_dedupeKey_key" ON "CoParentEvent"("dedupeKey");
ALTER TABLE "CoParentDailyUpdate" ADD COLUMN "dedupeKey" TEXT;
CREATE UNIQUE INDEX "CoParentDailyUpdate_dedupeKey_key" ON "CoParentDailyUpdate"("dedupeKey");
