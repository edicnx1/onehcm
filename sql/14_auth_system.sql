-- =====================================================================
-- 14_auth_system.sql — Authentication & User Accounts
-- =====================================================================

-- 1. Table des comptes utilisateurs
CREATE TABLE IF NOT EXISTS core.user_account (
    id                  BIGINT PRIMARY KEY REFERENCES hr.person(id),
    username            TEXT UNIQUE NOT NULL,
    password_hash       TEXT NOT NULL,
    role                TEXT NOT NULL,
    is_active           BOOLEAN NOT NULL DEFAULT true,
    must_change_password BOOLEAN NOT NULL DEFAULT false,
    last_login          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Table des tokens de réinitialisation de mot de passe
CREATE TABLE IF NOT EXISTS core.password_reset_tokens (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT NOT NULL REFERENCES core.user_account(id) ON DELETE CASCADE,
    token               TEXT NOT NULL,
    expires_at          TIMESTAMPTZ NOT NULL,
    is_used             BOOLEAN NOT NULL DEFAULT false,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS password_reset_tokens_token_idx ON core.password_reset_tokens (token);

-- 3. Table des Refresh Tokens (Fidèle à l'implémentation locale)
CREATE TABLE IF NOT EXISTS core.refresh_tokens (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             BIGINT NOT NULL REFERENCES core.user_account(id) ON DELETE CASCADE,
    token               TEXT UNIQUE NOT NULL,
    expires_at          TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    is_revoked          BOOLEAN NOT NULL DEFAULT false,
    replaced_by_token   TEXT
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON core.refresh_tokens (token);
CREATE INDEX IF NOT EXISTS refresh_tokens_user_id_idx ON core.refresh_tokens (user_id);

-- 4. Permissions pour seeg_api (app_rw)
GRANT SELECT, INSERT, UPDATE, DELETE ON core.user_account TO seeg_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON core.password_reset_tokens TO seeg_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON core.refresh_tokens TO seeg_api;
GRANT USAGE, SELECT ON SEQUENCE core.password_reset_tokens_id_seq TO seeg_api;

-- Permission de lecture pour seeg_api_ro
GRANT SELECT ON core.user_account, core.password_reset_tokens, core.refresh_tokens TO seeg_api_ro;
