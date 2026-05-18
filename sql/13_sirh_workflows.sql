-- =====================================================================
-- SEEG SIRH Workflow Extensions
-- Adding status and metadata columns for HS, Leaves and CASI
-- =====================================================================

-- 1. Overtime (Module 8)
ALTER TABLE time_.overtime 
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Nouvelle' 
    CHECK (status IN ('Nouvelle','En attente','Validé RH','Refusé')),
ADD COLUMN IF NOT EXISTS motif TEXT,
ADD COLUMN IF NOT EXISTS commentaire_chef TEXT,
ADD COLUMN IF NOT EXISTS commentaire_employe TEXT,
ADD COLUMN IF NOT EXISTS cas_confirmation SMALLINT CHECK (cas_confirmation IN (1, 2, 3)),
ADD COLUMN IF NOT EXISTS heures_confirmees NUMERIC(6,2),
ADD COLUMN IF NOT EXISTS ria_blob_id UUID,
ADD COLUMN IF NOT EXISTS chef_secteur_id BIGINT REFERENCES hr.employee(id);

-- 2. Absences / Leaves (Module 27)
ALTER TABLE time_.absence 
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Nouvelle'
    CHECK (status IN ('Nouvelle','En attente','Validé RH','Refusé')),
ADD COLUMN IF NOT EXISTS motif TEXT,
ADD COLUMN IF NOT EXISTS motif_rejet TEXT,
ADD COLUMN IF NOT EXISTS piece_jointe_blob_id UUID,
ADD COLUMN IF NOT EXISTS ae_blob_id UUID,
ADD COLUMN IF NOT EXISTS validated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS validated_by TEXT;

-- 3. Legal Documents (Module 5.1)
CREATE TABLE IF NOT EXISTS core.legal_document (
    id              BIGSERIAL PRIMARY KEY,
    titre           TEXT NOT NULL,
    reference_code  TEXT,
    date_parution   DATE,
    status          TEXT NOT NULL DEFAULT 'NOUVEAU'
                    CHECK (status IN ('NOUVEAU','EN_ATTENTE','EN_COURS','INTEGRE','REJETE')),
    bucket          TEXT NOT NULL,
    object_key      TEXT NOT NULL,
    content_type    TEXT NOT NULL DEFAULT 'application/pdf',
    size_bytes      BIGINT NOT NULL,
    uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    uploaded_by     TEXT NOT NULL
);

-- 4. CASI Loans (Module 29)
CREATE TABLE IF NOT EXISTS pay.casi_loan_request (
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee(id),
    montant_devis   NUMERIC(14,2) NOT NULL,
    date_demande    DATE NOT NULL DEFAULT CURRENT_DATE,
    status          TEXT NOT NULL DEFAULT 'EN_ATTENTE'
                    CHECK (status IN ('EN_ATTENTE','VALIDE','REFUSE')),
    motif_refus     TEXT,
    decided_at      TIMESTAMPTZ,
    decided_by      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. External Files (Module 15)
CREATE TABLE IF NOT EXISTS core.external_file (
    id              BIGSERIAL PRIMARY KEY,
    filename        TEXT NOT NULL,
    file_type       TEXT NOT NULL CHECK (file_type IN ('SINGA','ASSURANCE_AUTO')),
    status          TEXT NOT NULL DEFAULT 'DISPONIBLE'
                    CHECK (status IN ('DISPONIBLE','TRANSFERE','ARCHIVE','INTEGRE')),
    size_bytes      BIGINT NOT NULL,
    bucket          TEXT NOT NULL,
    object_key      TEXT NOT NULL,
    uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    uploaded_by     TEXT NOT NULL,
    transferred_at  TIMESTAMPTZ,
    archived_at     TIMESTAMPTZ
);

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON core.legal_document TO seeg_api;
GRANT SELECT ON core.legal_document TO seeg_api_ro;
GRANT USAGE, SELECT ON SEQUENCE core.legal_document_id_seq TO seeg_api;

GRANT SELECT, INSERT, UPDATE, DELETE ON pay.casi_loan_request TO seeg_api;
GRANT SELECT ON pay.casi_loan_request TO seeg_api_ro;
GRANT USAGE, SELECT ON SEQUENCE pay.casi_loan_request_id_seq TO seeg_api;

GRANT SELECT, INSERT, UPDATE, DELETE ON core.external_file TO seeg_api;
GRANT SELECT ON core.external_file TO seeg_api_ro;
GRANT USAGE, SELECT ON SEQUENCE core.external_file_id_seq TO seeg_api;
