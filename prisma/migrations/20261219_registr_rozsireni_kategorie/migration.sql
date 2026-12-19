-- Rozšíření registru subjektů (19. 12. 2026): policie, státní
-- zastupitelství a celostátní instituce. Jen přidání hodnot enumu,
-- žádná data se nemaží ani nemění.
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'POLICIE';
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'STATNI_ZASTUPITELSTVI';
ALTER TYPE "EntityType" ADD VALUE IF NOT EXISTS 'STATNI_INSTITUCE';
