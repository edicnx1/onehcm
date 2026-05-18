-- =============================================================================
-- 10_app_audit_standard.sql
-- Adds:
--   - audit.app_audit_logs : Standard Application Audit Log table
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS audit;

CREATE TABLE IF NOT EXISTS audit.app_audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timestamp       TIMESTAMPTZ NOT NULL DEFAULT now(),
    user_id         TEXT,                            -- ID de l'utilisateur (JWT)
    action          TEXT NOT NULL,                   -- Create, Update, Delete, etc.
    entity_name     TEXT NOT NULL,                   -- Table ou Objet modifié
    entity_id       TEXT,                            -- Clé primaire de l'entité
    old_values      JSONB,                           -- État avant (null si Create)
    new_values      JSONB,                           -- État après (null si Delete)
    ip_address      TEXT,                            -- IP de l'appelant
    user_agent      TEXT,                            -- Navigateur/Client
    request_id      TEXT                             -- Corrélation avec les logs API
);

CREATE INDEX IF NOT EXISTS idx_app_audit_timestamp ON audit.app_audit_logs (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_app_audit_user_id ON audit.app_audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_app_audit_entity ON audit.app_audit_logs (entity_name, entity_id);

GRANT SELECT, INSERT ON audit.app_audit_logs TO seeg_app_rw;
GRANT SELECT ON audit.app_audit_logs TO seeg_app_ro;
