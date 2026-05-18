-- =============================================================================
-- 06_engine.sql — payroll-engine specific schema (rubrique bindings, runs,
--                 effective-dating constraints, formula tests).
--
-- Apply AFTER 01_schema.sql (which already declared rules.formula and
-- rules.calculation_run with placeholder columns).
-- =============================================================================

-- 1.  Strengthen rules.formula --------------------------------------------------
ALTER TABLE rules.formula
    ADD COLUMN IF NOT EXISTS author          TEXT,
    ADD COLUMN IF NOT EXISTS created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD COLUMN IF NOT EXISTS comment         TEXT;

-- Forbid overlapping effective periods for the same code (otherwise the runner
-- would not know which version to pick at a given pay_date).
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'formula_no_overlap'
    ) THEN
        EXECUTE $sql$
            ALTER TABLE rules.formula
            ADD CONSTRAINT formula_no_overlap
            EXCLUDE USING gist
                (code WITH =, effective_period WITH &&)
        $sql$;
    END IF;
END$$;

-- 2.  Bind formulas to the rubrique catalog ------------------------------------
CREATE TABLE IF NOT EXISTS rules.rubrique_binding (
    id                  BIGSERIAL PRIMARY KEY,
    rubrique_code       TEXT     NOT NULL REFERENCES pay.rubrique(code),
    formula_code        TEXT     NOT NULL,
    formula_version     INTEGER  NOT NULL,
    binding_kind        TEXT     NOT NULL CHECK (binding_kind IN
                                  ('amount','base','rate','quantity','condition')),
    effective_period    DATERANGE NOT NULL,
    note                TEXT,
    FOREIGN KEY (formula_code, formula_version) REFERENCES rules.formula(code, version),
    -- One (rubrique, kind) cannot have two formulas active at the same time.
    EXCLUDE USING gist
        (rubrique_code WITH =, binding_kind WITH =, effective_period WITH &&)
);
CREATE INDEX IF NOT EXISTS rubrique_binding_rub_idx
    ON rules.rubrique_binding (rubrique_code, binding_kind);

-- 3.  Engine runs --------------------------------------------------------------
-- Augment the existing rules.calculation_run that 01_schema.sql declared.
ALTER TABLE rules.calculation_run
    ADD COLUMN IF NOT EXISTS status          TEXT NOT NULL DEFAULT 'running'
        CHECK (status IN ('running','succeeded','failed','aborted')),
    ADD COLUMN IF NOT EXISTS dry_run         BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS errors_count    INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS notes           TEXT;

CREATE INDEX IF NOT EXISTS calc_run_period_idx
    ON rules.calculation_run (period_id, started_at DESC);

-- Per-employee outcome of a run (so the UI can drill in)
CREATE TABLE IF NOT EXISTS rules.calculation_run_employee (
    run_id          BIGINT NOT NULL REFERENCES rules.calculation_run(id) ON DELETE CASCADE,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee(id),
    status          TEXT   NOT NULL CHECK (status IN ('ok','warn','error','skipped')),
    error_code      TEXT,
    error_message   TEXT,
    net_a_payer     NUMERIC(20,2),
    net_a_payer_ref NUMERIC(20,2),    -- value previously recorded by META4 (for replay validation)
    delta           NUMERIC(20,2) GENERATED ALWAYS AS
                       (COALESCE(net_a_payer,0) - COALESCE(net_a_payer_ref,0)) STORED,
    PRIMARY KEY (run_id, employee_id)
);
CREATE INDEX IF NOT EXISTS calc_run_employee_status_idx
    ON rules.calculation_run_employee (run_id, status);

-- 4.  Mining/bootstrap notes ---------------------------------------------------
-- Used by etl/bootstrap_formulas.py to log per-rubrique candidate formulas
-- and confidence so a human can review.
CREATE TABLE IF NOT EXISTS rules.formula_candidate (
    id              BIGSERIAL PRIMARY KEY,
    rubrique_code   TEXT    NOT NULL REFERENCES pay.rubrique(code),
    candidate       TEXT    NOT NULL,            -- DSL source
    confidence      NUMERIC(6,4) NOT NULL,       -- 0..1, % of samples that match
    samples_total   INTEGER NOT NULL,
    samples_matched INTEGER NOT NULL,
    detected_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    notes           JSONB
);
CREATE INDEX IF NOT EXISTS formula_candidate_rub_idx
    ON rules.formula_candidate (rubrique_code, confidence DESC);

-- 5.  Grants -------------------------------------------------------------------
GRANT SELECT                              ON rules.formula, rules.rubrique_binding,
                                             rules.formula_candidate
                                          TO seeg_app_ro, seeg_app_rw, seeg_engine, seeg_reporter;
GRANT SELECT, INSERT, UPDATE, DELETE      ON rules.formula, rules.rubrique_binding,
                                             rules.formula_candidate
                                          TO seeg_engine, seeg_app_rw;
GRANT SELECT, INSERT, UPDATE              ON rules.calculation_run,
                                             rules.calculation_run_employee
                                          TO seeg_engine, seeg_app_rw;
GRANT USAGE, SELECT                       ON ALL SEQUENCES IN SCHEMA rules
                                          TO seeg_engine, seeg_app_rw;

-- 6.  Engine-vs-META4 discriminator on payslip lines ---------------------------
-- Lets the engine rewrite its own rows without clobbering the META4 baseline
-- imported by the ETL.  Existing rows keep the default 'meta4'.
ALTER TABLE pay.payslip_line
    ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'meta4'
        CHECK (source IN ('meta4','engine','manual'));
CREATE INDEX IF NOT EXISTS payslip_line_source_idx
    ON pay.payslip_line (payslip_id, source);

ALTER TABLE pay.payslip
    ADD COLUMN IF NOT EXISTS source     TEXT        NOT NULL DEFAULT 'meta4'
        CHECK (source IN ('meta4','engine','manual')),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

GRANT SELECT, INSERT, UPDATE, DELETE ON pay.payslip, pay.payslip_line TO seeg_engine;
