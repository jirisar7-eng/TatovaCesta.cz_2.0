-- Opravy nalezu auditora nocni smeny: AuditEvent seq + append-only,
-- StoredFile hash serverove atestace, outbox index pro recovery claimu.
ALTER TABLE "AuditEvent" ADD COLUMN IF NOT EXISTS "seq" BIGSERIAL;
CREATE UNIQUE INDEX IF NOT EXISTS "AuditEvent_seq_key" ON "AuditEvent"("seq");
ALTER TABLE "StoredFile" ADD COLUMN IF NOT EXISTS "scanAttestationHash" TEXT;
CREATE INDEX IF NOT EXISTS "EmailOutbox_status_claimedUntil_idx" ON "EmailOutbox"("status","claimedUntil");
-- Append-only: auditni zaznam nejde menit ani mazat ani aplikacnim
-- uzivatelem; oprava jen novym zaznamem v retezu.
CREATE OR REPLACE FUNCTION "audit_event_append_only"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'AuditEvent je append-only';
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS "AuditEvent_append_only" ON "AuditEvent";
CREATE TRIGGER "AuditEvent_append_only"
  BEFORE UPDATE OR DELETE ON "AuditEvent"
  FOR EACH ROW EXECUTE FUNCTION "audit_event_append_only"();
