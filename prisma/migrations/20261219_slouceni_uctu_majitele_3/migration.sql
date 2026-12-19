-- Opětovné sloučení účtů majitele 19. 12. 2026 (po reloginu vznikl duplicitní USER, protože přihlášení nehledalo podle googleEmail a OWNER_GOOGLE_EMAIL nebyla nastavená): Jiřího účet sarji@seznam.cz
-- (SUPER_ADMIN_OWNER, trezor) a druhý účet vzniklý přihlášením přes
-- Google (mallfuriionn@gmail.com, SUPER_ADMIN, aktivní 2FA) jsou jeden
-- člověk. Google identita, 2FA a všechna data druhého účtu se přesunou
-- na účet majitele a druhý účet se smaže. Majitel je pak jediný.
-- Idempotentní: když druhý účet neexistuje, jen se srovná role majitele.
DO $$
DECLARE
  target_id text;
  source_id text;
  src "User"%ROWTYPE;
  fk record;
  col record;
  row_ctids tid[];
  row_ctid tid;
BEGIN
  SELECT "id" INTO target_id FROM "User" WHERE lower("email") = 'sarji@seznam.cz';
  IF target_id IS NULL THEN
    RETURN;
  END IF;

  SELECT "id" INTO source_id FROM "User"
  WHERE "id" <> target_id
    AND (lower("email") = 'mallfuriionn@gmail.com'
      OR lower(COALESCE("googleEmail", '')) = 'mallfuriionn@gmail.com'
      OR ("microsoftId" IS NOT NULL AND "microsoftId" = (SELECT "microsoftId" FROM "User" WHERE "id" = target_id))
      OR (lower(COALESCE("microsoftEmail", '')) <> '' AND lower("microsoftEmail") = lower(COALESCE((SELECT "microsoftEmail" FROM "User" WHERE "id" = target_id), ''))))
  ORDER BY (lower("email") = 'mallfuriionn@gmail.com') DESC
  LIMIT 1;

  IF source_id IS NOT NULL THEN
    SELECT * INTO src FROM "User" WHERE "id" = source_id;

    -- Uvolnit unikátní provider ID, ať jdou zapsat majiteli.
    UPDATE "User" SET "googleId" = NULL, "microsoftId" = NULL WHERE "id" = source_id;

    -- Identita, 2FA a chybějící údaje na účet majitele. Heslo, jméno
    -- a avatar majitele se nepřepisují, jen doplňují, když chybí.
    UPDATE "User" SET
      "role" = 'SUPER_ADMIN_OWNER',
      "status" = 'ACTIVE',
      "name" = CASE WHEN "name" IN ('Super Admin', '') AND src."name" NOT IN ('Super Admin', '')
                    THEN src."name" ELSE "name" END,
      "googleId" = COALESCE(src."googleId", "googleId"),
      "googleEmail" = 'mallfuriionn@gmail.com',
      "microsoftId" = COALESCE("microsoftId", src."microsoftId"),
      "microsoftEmail" = COALESCE("microsoftEmail", src."microsoftEmail"),
      "passwordHash" = COALESCE("passwordHash", src."passwordHash"),
      "phone" = COALESCE("phone", src."phone"),
      "bio" = COALESCE("bio", src."bio"),
      "avatar" = COALESCE("avatar", src."avatar"),
      "totpEnabled" = "totpEnabled" OR src."totpEnabled",
      "totpSecret" = CASE WHEN "totpEnabled" THEN "totpSecret" ELSE src."totpSecret" END,
      "totpBackupCodes" = CASE WHEN "totpEnabled" THEN "totpBackupCodes" ELSE src."totpBackupCodes" END,
      "lastLoginAt" = GREATEST(COALESCE("lastLoginAt", src."lastLoginAt"), COALESCE(src."lastLoginAt", "lastLoginAt")),
      "updatedAt" = CURRENT_TIMESTAMP
    WHERE "id" = target_id;

    -- Všechny FK odkazy na druhý účet přesměrovat na majitele, řádek
    -- po řádku: duplicitní řádek (unikátní konflikt) se smaže, ostatní
    -- se přesunou. Nic se neztratí kromě skutečných duplicit.
    FOR fk IN
      SELECT c.conrelid::regclass::text AS tbl, a.attname AS colname
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
      WHERE c.contype = 'f'
        AND c.confrelid = '"User"'::regclass
        AND array_length(c.conkey, 1) = 1
        AND c.conrelid <> '"User"'::regclass
    LOOP
      EXECUTE format('SELECT COALESCE(array_agg(ctid), ARRAY[]::tid[]) FROM %s WHERE %I = $1', fk.tbl, fk.colname)
        INTO row_ctids USING source_id;
      FOREACH row_ctid IN ARRAY row_ctids LOOP
        BEGIN
          EXECUTE format('UPDATE %s SET %I = $1 WHERE ctid = $2', fk.tbl, fk.colname)
            USING target_id, row_ctid;
        EXCEPTION WHEN unique_violation THEN
          EXECUTE format('DELETE FROM %s WHERE ctid = $1', fk.tbl) USING row_ctid;
        END;
      END LOOP;
    END LOOP;

    -- Textové odkazy na uživatele bez FK (autor, tvůrce, aktér apod.).
    FOR col IN
      SELECT c.table_name AS tbl, c.column_name AS colname
      FROM information_schema.columns c
      JOIN information_schema.tables t
        ON t.table_schema = c.table_schema AND t.table_name = c.table_name
       AND t.table_type = 'BASE TABLE'
      WHERE c.table_schema = 'public'
        AND c.table_name <> 'User'
        AND c.data_type IN ('text', 'character varying')
        AND c.column_name IN ('userId', 'authorId', 'ownerId', 'actorId',
          'createdBy', 'createdById', 'updatedBy', 'approvedBy', 'approvedById',
          'assignedById', 'assignedToId', 'claimedBy', 'initiatedBy', 'invitedBy',
          'publishedById', 'rejectedBy', 'rejectedById', 'requesterId',
          'reviewedById', 'uploadedBy', 'validatedById', 'verifiedBy', 'verifiedById')
    LOOP
      EXECUTE format('SELECT COALESCE(array_agg(ctid), ARRAY[]::tid[]) FROM %I WHERE %I = $1', col.tbl, col.colname)
        INTO row_ctids USING source_id;
      FOREACH row_ctid IN ARRAY row_ctids LOOP
        BEGIN
          EXECUTE format('UPDATE %I SET %I = $1 WHERE ctid = $2', col.tbl, col.colname)
            USING target_id, row_ctid;
        EXCEPTION WHEN unique_violation THEN
          EXECUTE format('DELETE FROM %I WHERE ctid = $1', col.tbl) USING row_ctid;
        END;
      END LOOP;
    END LOOP;

    DELETE FROM "User" WHERE "id" = source_id;
  END IF;

  -- Majitel jediný a vždy SUPER_ADMIN_OWNER, s propojeným Google e-mailem.
  UPDATE "User" SET "role" = 'SUPER_ADMIN_OWNER', "status" = 'ACTIVE',
    "googleEmail" = COALESCE("googleEmail", 'mallfuriionn@gmail.com')
  WHERE "id" = target_id;

  INSERT INTO "Role" ("id", "key", "name", "description", "requiresMfa", "createdAt", "updatedAt")
  VALUES (gen_random_uuid()::text, 'SUPER_ADMIN_OWNER', 'Majitel (super administrátor)',
          'Jediný majitel portálu, trezor tajemství (P0)', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  ON CONFLICT ("key") DO UPDATE SET "requiresMfa" = true, "updatedAt" = CURRENT_TIMESTAMP;

  INSERT INTO "UserRole" ("id", "userId", "roleId", "createdAt")
  SELECT gen_random_uuid()::text, target_id, r."id", CURRENT_TIMESTAMP
  FROM "Role" r WHERE r."key" = 'SUPER_ADMIN_OWNER'
  ON CONFLICT ("userId", "roleId") DO NOTHING;
END $$;
