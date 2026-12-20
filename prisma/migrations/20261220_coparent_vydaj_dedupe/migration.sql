-- CoParent výdaje: obsahový dedupeKey s unikátním indexem (stejný
-- vzor jako dítě/událost/předání). Klíč nese dvouminutové okno, takže
-- pozdější stejný výdaj projde a souběžný duplikát zastaví DB.
-- Existující řádky zůstávají NULL, nic se nemaže ani neslučuje.
ALTER TABLE "CoParentExpense" ADD COLUMN "dedupeKey" TEXT;
CREATE UNIQUE INDEX "CoParentExpense_dedupeKey_key" ON "CoParentExpense"("dedupeKey");
