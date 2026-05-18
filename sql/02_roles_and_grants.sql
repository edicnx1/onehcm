-- =============================================================================
-- 02_roles_and_grants.sql — Application roles for the SEEG PostgreSQL database.
-- =============================================================================
-- Roles:
--   seeg_app_ro     : read-only API surface (most GET endpoints)
--   seeg_app_rw     : transactional writes from the C# backend (CUD on hr/pay)
--   seeg_engine     : payroll engine (C/C++) — recalculation, full pay.* writes
--   seeg_etl        : ETL/import (Oracle → PG, manual reloads)
--   seeg_reporter   : BI / dashboards (read-only, sees `reporting` views only)
--
-- Login users (passwords managed out-of-band via env / vault):
--   seeg_api        -> default GROUP seeg_app_rw
--   seeg_api_ro     -> default GROUP seeg_app_ro
--   seeg_engine_svc -> default GROUP seeg_engine
--   seeg_etl_svc    -> default GROUP seeg_etl
--   seeg_bi         -> default GROUP seeg_reporter
--
-- The owner of all SEEG schemas (`seeg`, the bootstrap super-user) is excluded
-- from app traffic and reserved for migrations and DDL.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Group roles (NOLOGIN) — these carry the privileges
-- -----------------------------------------------------------------------------
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='seeg_app_ro')   THEN CREATE ROLE seeg_app_ro   NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='seeg_app_rw')   THEN CREATE ROLE seeg_app_rw   NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='seeg_engine')   THEN CREATE ROLE seeg_engine   NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='seeg_etl')      THEN CREATE ROLE seeg_etl      NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='seeg_reporter') THEN CREATE ROLE seeg_reporter NOLOGIN; END IF;
END $$;

-- -----------------------------------------------------------------------------
-- USAGE on schemas (everyone needs USAGE before they can SELECT)
-- -----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA core, hr, time_, pay, rules, legacy_compat, reporting
    TO seeg_app_ro, seeg_app_rw, seeg_engine, seeg_reporter;
GRANT USAGE ON SCHEMA audit
    TO seeg_app_rw, seeg_engine;
GRANT USAGE ON SCHEMA core, hr, time_, pay, rules, audit, legacy_compat, reporting
    TO seeg_etl;

-- -----------------------------------------------------------------------------
-- READ-ONLY group: everything except `audit` (PII/security log)
-- -----------------------------------------------------------------------------
GRANT SELECT ON ALL TABLES IN SCHEMA core, hr, time_, pay, rules, legacy_compat, reporting
    TO seeg_app_ro;

ALTER DEFAULT PRIVILEGES IN SCHEMA core, hr, time_, pay, rules, legacy_compat, reporting
    GRANT SELECT ON TABLES TO seeg_app_ro;

-- -----------------------------------------------------------------------------
-- READ-WRITE group: API can mutate hr.*, pay.period_input, pay.payslip_document.
-- Cannot rewrite calculated payslips/payslip_lines (engine-owned).
-- -----------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE
    ON ALL TABLES IN SCHEMA hr, time_
    TO seeg_app_rw;
GRANT SELECT
    ON ALL TABLES IN SCHEMA core, rules, legacy_compat, reporting
    TO seeg_app_rw;
GRANT SELECT, INSERT, UPDATE, DELETE
    ON pay.period_input, pay.payment_batch
    TO seeg_app_rw;
-- pay.payslip_document is granted in 03_audit_and_documents.sql
GRANT SELECT ON pay.period, pay.payslip, pay.payslip_line, pay.rubrique,
                pay.cumul_das, pay.gl_posting
    TO seeg_app_rw;
-- audit.event_log INSERT grant lives in 03_audit_and_documents.sql
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA hr, time_, pay TO seeg_app_rw;

ALTER DEFAULT PRIVILEGES IN SCHEMA hr, time_
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO seeg_app_rw;
ALTER DEFAULT PRIVILEGES IN SCHEMA hr, time_, pay
    GRANT USAGE, SELECT ON SEQUENCES TO seeg_app_rw;

-- -----------------------------------------------------------------------------
-- ENGINE group: full write on pay.* + rules.*, read on hr/core
-- -----------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE
    ON ALL TABLES IN SCHEMA pay, rules
    TO seeg_engine;
GRANT SELECT
    ON ALL TABLES IN SCHEMA core, hr, time_
    TO seeg_engine;
-- audit.event_log INSERT grant lives in 03_audit_and_documents.sql
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA pay, rules TO seeg_engine;

ALTER DEFAULT PRIVILEGES IN SCHEMA pay, rules
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO seeg_engine;
ALTER DEFAULT PRIVILEGES IN SCHEMA pay, rules, audit
    GRANT USAGE, SELECT ON SEQUENCES TO seeg_engine;

-- -----------------------------------------------------------------------------
-- ETL group: full write on every schema except audit (audit immutable from ETL)
-- -----------------------------------------------------------------------------
GRANT ALL ON ALL TABLES    IN SCHEMA core, hr, time_, pay, rules, legacy_compat TO seeg_etl;
GRANT ALL ON ALL SEQUENCES IN SCHEMA core, hr, time_, pay, rules                TO seeg_etl;
ALTER DEFAULT PRIVILEGES IN SCHEMA core, hr, time_, pay, rules, legacy_compat
    GRANT ALL ON TABLES    TO seeg_etl;
ALTER DEFAULT PRIVILEGES IN SCHEMA core, hr, time_, pay, rules, legacy_compat
    GRANT ALL ON SEQUENCES TO seeg_etl;

-- -----------------------------------------------------------------------------
-- REPORTER group: ONLY the `reporting` schema (curated views, no PII columns)
-- -----------------------------------------------------------------------------
GRANT SELECT ON ALL TABLES IN SCHEMA reporting TO seeg_reporter;
ALTER DEFAULT PRIVILEGES IN SCHEMA reporting
    GRANT SELECT ON TABLES TO seeg_reporter;

-- -----------------------------------------------------------------------------
-- Login roles (passwords are placeholders — replace via vault/secrets manager)
-- -----------------------------------------------------------------------------
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='seeg_api')        THEN
        CREATE ROLE seeg_api        LOGIN PASSWORD 'change-me-api'; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='seeg_api_ro')     THEN
        CREATE ROLE seeg_api_ro     LOGIN PASSWORD 'change-me-api-ro'; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='seeg_engine_svc') THEN
        CREATE ROLE seeg_engine_svc LOGIN PASSWORD 'change-me-engine'; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='seeg_etl_svc')    THEN
        CREATE ROLE seeg_etl_svc    LOGIN PASSWORD 'change-me-etl'; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='seeg_bi')         THEN
        CREATE ROLE seeg_bi         LOGIN PASSWORD 'change-me-bi'; END IF;
END $$;

GRANT seeg_app_rw   TO seeg_api;
GRANT seeg_app_ro   TO seeg_api_ro;
GRANT seeg_engine   TO seeg_engine_svc;
GRANT seeg_etl      TO seeg_etl_svc;
GRANT seeg_reporter TO seeg_bi;

-- Default search_path for app users (so they don't need to qualify everything)
ALTER ROLE seeg_api        SET search_path = hr, pay, core, public;
ALTER ROLE seeg_api_ro     SET search_path = hr, pay, core, legacy_compat, public;
ALTER ROLE seeg_engine_svc SET search_path = pay, rules, hr, core, public;

-- Statement timeout safety nets (protect against runaway queries)
ALTER ROLE seeg_api      SET statement_timeout    = '30s';
ALTER ROLE seeg_api_ro   SET statement_timeout    = '30s';
ALTER ROLE seeg_bi       SET statement_timeout    = '5min';
ALTER ROLE seeg_engine_svc SET statement_timeout  = '0';     -- engine runs long jobs
