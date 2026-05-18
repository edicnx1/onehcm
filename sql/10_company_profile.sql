-- Table for Company Profile (Profil Entreprise)

CREATE TABLE IF NOT EXISTS core.company_profile (
    id BIGSERIAL PRIMARY KEY,
    org_id SMALLINT NOT NULL REFERENCES core.organization DEFAULT 1,
    raison_sociale TEXT NOT NULL,
    rccm TEXT NOT NULL,
    nif TEXT NOT NULL,
    siege_social TEXT NOT NULL,
    secteur_activite TEXT,
    representant_legal TEXT NOT NULL,
    telephone TEXT,
    email TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by TEXT NOT NULL,
    archived_at TIMESTAMPTZ
);

-- Ensure only one active profile per org_id
CREATE UNIQUE INDEX company_profile_active_idx ON core.company_profile (org_id) WHERE is_active = true;

-- For activity logs (Dashboard Module 1), we can reuse audit.event_log if it exists.
-- But the prompt asked for "audit.event_log". Let's create it if it doesn't exist,
-- though SEEG_NEW_ARCHITECTURE mentioned audit tables.

CREATE SCHEMA IF NOT EXISTS audit;

CREATE TABLE IF NOT EXISTS audit.event_log (
    id BIGSERIAL PRIMARY KEY,
    actor_id TEXT,
    actor_nom TEXT,
    actor_role TEXT,
    module TEXT NOT NULL,
    action TEXT NOT NULL,
    status TEXT NOT NULL,
    details TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Permissions
GRANT USAGE ON SCHEMA core TO seeg_api, seeg_api_ro;
GRANT SELECT, INSERT, UPDATE, DELETE ON core.company_profile TO seeg_api;
GRANT SELECT ON core.company_profile TO seeg_api_ro;
GRANT USAGE, SELECT ON SEQUENCE core.company_profile_id_seq TO seeg_api;

GRANT USAGE ON SCHEMA audit TO seeg_api, seeg_api_ro;
GRANT SELECT, INSERT, UPDATE, DELETE ON audit.event_log TO seeg_api;
GRANT SELECT ON audit.event_log TO seeg_api_ro;
GRANT USAGE, SELECT ON SEQUENCE audit.event_log_id_seq TO seeg_api;
