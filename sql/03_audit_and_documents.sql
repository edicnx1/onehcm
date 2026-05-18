-- =============================================================================
-- 03_audit_and_documents.sql
-- Adds:
--   - audit.event_log     : structured audit trail (who/what/when/old/new)
--   - pay.payslip_document : pointer table to PDFs stored in MinIO/S3
--                            (PDF bytes themselves stay outside Postgres)
--   - pay.document_text    : extracted searchable text + tsvector index
--                            (full-text search on rendered payslips)
-- =============================================================================

-- ---------- AUDIT ------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS audit;

CREATE TABLE IF NOT EXISTS audit.event_log (
    id              BIGSERIAL PRIMARY KEY,
    event_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    actor_user_id   TEXT,                            -- subject claim from JWT
    actor_role      TEXT,                            -- best-effort role at time of action
    action          TEXT NOT NULL,                   -- e.g. 'EMPLOYEE_UPDATE','PAYSLIP_RECALC'
    target_kind     TEXT NOT NULL,                   -- e.g. 'employee','payslip','period'
    target_id       TEXT,                            -- string for flexibility (uuid/bigint)
    request_id      TEXT,                            -- correlate to API request log
    ip              INET,
    diff            JSONB,                           -- {before, after, fields_changed}
    note            TEXT
);
CREATE INDEX IF NOT EXISTS event_log_actor_at_idx ON audit.event_log (actor_user_id, event_at DESC);
CREATE INDEX IF NOT EXISTS event_log_target_idx   ON audit.event_log (target_kind, target_id);
CREATE INDEX IF NOT EXISTS event_log_action_at_idx ON audit.event_log (action, event_at DESC);

-- ---------- PAYSLIP DOCUMENTS (MinIO/S3 pointers) ----------------------------
-- The actual PDFs live in object storage. This table is the queryable index.
-- One payslip can have multiple documents (draft, signed, reissue, …).
CREATE TABLE IF NOT EXISTS pay.payslip_document (
    id              BIGSERIAL PRIMARY KEY,
    payslip_id      BIGINT NOT NULL REFERENCES pay.payslip(id) ON DELETE CASCADE,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee(id),
    period_id       BIGINT NOT NULL REFERENCES pay.period(id),
    -- object storage pointer
    bucket          TEXT NOT NULL,                   -- e.g. 'seeg-payslips'
    object_key      TEXT NOT NULL,                   -- e.g. '2026/02/8141/cnx2603-p3.pdf'
    content_type    TEXT NOT NULL DEFAULT 'application/pdf',
    size_bytes      BIGINT NOT NULL,
    sha256          BYTEA NOT NULL,                  -- 32 bytes; for dedup + integrity
    -- categorisation
    kind            TEXT NOT NULL DEFAULT 'payslip'
                       CHECK (kind IN ('payslip','reissue','draft','attestation','other')),
    language        CHAR(2) NOT NULL DEFAULT 'fr',
    page_count      INT,
    -- lifecycle
    generated_by    TEXT NOT NULL,                   -- 'engine','manual','etl'
    generated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    superseded_by   BIGINT REFERENCES pay.payslip_document(id),
    superseded_at   TIMESTAMPTZ,
    -- arbitrary tags (HR can add things like 'contested','signed-by-employee')
    tags            JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (bucket, object_key)
);

CREATE INDEX IF NOT EXISTS payslip_document_payslip_idx
    ON pay.payslip_document (payslip_id);
CREATE INDEX IF NOT EXISTS payslip_document_employee_period_idx
    ON pay.payslip_document (employee_id, period_id);
CREATE INDEX IF NOT EXISTS payslip_document_period_kind_idx
    ON pay.payslip_document (period_id, kind);
CREATE INDEX IF NOT EXISTS payslip_document_sha256_idx
    ON pay.payslip_document (sha256);
CREATE INDEX IF NOT EXISTS payslip_document_tags_gin
    ON pay.payslip_document USING gin (tags jsonb_path_ops);

-- ---------- DOCUMENT TEXT (extracted full text for search) -------------------
-- Populated by the indexer worker after PDF generation (e.g. via pdftotext).
CREATE TABLE IF NOT EXISTS pay.document_text (
    document_id     BIGINT PRIMARY KEY REFERENCES pay.payslip_document(id) ON DELETE CASCADE,
    extracted_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    page_count      INT,
    text            TEXT NOT NULL,
    fts             TSVECTOR
                       GENERATED ALWAYS AS (to_tsvector('french', coalesce(text,''))) STORED
);
CREATE INDEX IF NOT EXISTS document_text_fts_idx
    ON pay.document_text USING gin (fts);

COMMENT ON TABLE pay.payslip_document IS
    'Pointer / index for payslip PDFs. Bytes live in MinIO/S3 under (bucket, object_key).';
COMMENT ON COLUMN pay.payslip_document.sha256 IS
    'SHA-256 of the PDF body, used for deduplication and integrity verification.';

-- Engine + RW need to manage these
GRANT SELECT, INSERT, UPDATE, DELETE ON pay.payslip_document, pay.document_text TO seeg_app_rw, seeg_engine;
GRANT USAGE, SELECT ON SEQUENCE pay.payslip_document_id_seq TO seeg_app_rw, seeg_engine;
GRANT SELECT ON pay.payslip_document, pay.document_text TO seeg_app_ro, seeg_reporter;

-- Audit log grants (was deferred from 02_roles_and_grants.sql due to ordering)
GRANT INSERT ON audit.event_log TO seeg_app_rw, seeg_engine;
GRANT USAGE, SELECT ON SEQUENCE audit.event_log_id_seq TO seeg_app_rw, seeg_engine;
GRANT SELECT ON audit.event_log TO seeg_app_ro;
