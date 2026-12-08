-- APPC 2026: Strict Append-Only Enforcement on "AuditLog"
-- Run once in Neon PostgreSQL SQL Editor to guarantee database-level audit immutability (UU PDP / OWASP).

CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'AuditLog is strictly append-only; % operations are prohibited.', TG_OP;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_log_immutable_update ON "AuditLog";
CREATE TRIGGER trg_audit_log_immutable_update
BEFORE UPDATE ON "AuditLog"
FOR EACH ROW
EXECUTE FUNCTION prevent_audit_log_mutation();

DROP TRIGGER IF EXISTS trg_audit_log_immutable_delete ON "AuditLog";
CREATE TRIGGER trg_audit_log_immutable_delete
BEFORE DELETE ON "AuditLog"
FOR EACH ROW
EXECUTE FUNCTION prevent_audit_log_mutation();
