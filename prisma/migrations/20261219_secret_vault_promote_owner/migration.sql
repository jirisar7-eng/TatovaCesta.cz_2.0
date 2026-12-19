-- Majitelem je jediný účet Jiřího. Povýšení jen tohoto účtu, nikdo jiný
-- roli SUPER_ADMIN_OWNER nedostane; server navíc u trezoru kontroluje
-- roli i e-mail majitele současně.
UPDATE "User" SET "role" = 'SUPER_ADMIN_OWNER' WHERE "email" = 'sarji@seznam.cz';
