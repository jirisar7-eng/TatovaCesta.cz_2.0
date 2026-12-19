-- Oprava 19. 12. 2026: seed při restartu vracel majitele ze
-- SUPER_ADMIN_OWNER zpět na SUPER_ADMIN, trezor pak majitele odmítal
-- („Trezor je přístupný pouze účtu majitele.“). Seed je opravený, aby
-- nikdy nesnižoval; tato migrace majitele znovu povýší (e-mail bez
-- ohledu na velikost písmen) a doplní katalog rolí i vazbu UserRole.
UPDATE "User"
SET "role" = 'SUPER_ADMIN_OWNER', "status" = 'ACTIVE'
WHERE lower("email") = 'sarji@seznam.cz';

INSERT INTO "Role" ("id", "key", "name", "description", "requiresMfa", "createdAt", "updatedAt")
VALUES (gen_random_uuid()::text, 'SUPER_ADMIN_OWNER', 'Majitel (super administrátor)',
        'Jediný majitel portálu, trezor tajemství (P0)', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO UPDATE SET "requiresMfa" = true, "updatedAt" = CURRENT_TIMESTAMP;

INSERT INTO "UserRole" ("id", "userId", "roleId", "createdAt")
SELECT gen_random_uuid()::text, u."id", r."id", CURRENT_TIMESTAMP
FROM "User" u CROSS JOIN "Role" r
WHERE lower(u."email") = 'sarji@seznam.cz' AND r."key" = 'SUPER_ADMIN_OWNER'
ON CONFLICT ("userId", "roleId") DO NOTHING;
