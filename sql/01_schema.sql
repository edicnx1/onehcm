-- =====================================================================
-- SEEG New PostgreSQL Schema (v1.0)
-- Faithful to SEEG_NEW_ARCHITECTURE.md §1, with small ETL-friendly tweaks
-- annotated by `-- NOTE:` comments.
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS btree_gist;          -- needed for EXCLUDE GIST with scalars

-- Schemas ----------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS hr;
CREATE SCHEMA IF NOT EXISTS time_;                  -- "time" is reserved-ish; use time_
CREATE SCHEMA IF NOT EXISTS pay;
CREATE SCHEMA IF NOT EXISTS rules;
CREATE SCHEMA IF NOT EXISTS audit;
CREATE SCHEMA IF NOT EXISTS legacy_compat;
CREATE SCHEMA IF NOT EXISTS reporting;

-- =====================================================================
-- core.* — reference data
-- =====================================================================

CREATE TABLE IF NOT EXISTS core.organization (
    id              SMALLINT PRIMARY KEY,
    code            TEXT UNIQUE NOT NULL,
    name            TEXT NOT NULL,
    base_currency   CHAR(3) NOT NULL DEFAULT 'XAF'
);

CREATE TABLE IF NOT EXISTS core.legal_entity (
    id              SMALLINT PRIMARY KEY,
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    code            TEXT UNIQUE NOT NULL,
    name            TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS core.work_unit (
    id              BIGINT PRIMARY KEY,
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    code            TEXT NOT NULL,
    name            TEXT NOT NULL,
    parent_id       BIGINT REFERENCES core.work_unit,
    direction_code  TEXT,
    service_code    TEXT,
    province_code   TEXT,
    UNIQUE (org_id, code)
);

CREATE TABLE IF NOT EXISTS core.collective_agreement_category (
    id              SMALLINT PRIMARY KEY,
    code            TEXT UNIQUE NOT NULL,
    label_fr        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS core.csp (
    code            TEXT PRIMARY KEY,                -- NOTE: widened from CHAR(2): some codes are longer
    college         CHAR(1) NOT NULL,
    label_fr        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS core.salary_grid (
    id              BIGSERIAL PRIMARY KEY,
    csp_code        TEXT NOT NULL REFERENCES core.csp,
    echelon         SMALLINT NOT NULL,
    cat_conv_id     SMALLINT REFERENCES core.collective_agreement_category,
    base_salary     NUMERIC(14,2) NOT NULL,
    effective_period DATERANGE NOT NULL,             -- NOTE: DATERANGE is enough here
    EXCLUDE USING gist (csp_code WITH =, echelon WITH =,
                        cat_conv_id WITH =, effective_period WITH &&)
);

CREATE TABLE IF NOT EXISTS core.job (
    id              BIGSERIAL PRIMARY KEY,
    code            TEXT UNIQUE NOT NULL,
    label_fr        TEXT NOT NULL,
    csp_code        TEXT REFERENCES core.csp
);

CREATE TABLE IF NOT EXISTS core.currency (
    code            CHAR(3) PRIMARY KEY,
    name            TEXT NOT NULL,
    decimals        SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS core.exchange_rate (
    base_code       CHAR(3) REFERENCES core.currency,
    quote_code      CHAR(3) REFERENCES core.currency,
    rate            NUMERIC(20,8) NOT NULL,
    effective_period DATERANGE NOT NULL,
    PRIMARY KEY (base_code, quote_code, effective_period)
);

CREATE TABLE IF NOT EXISTS core.tax_irpp_bracket (
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    bracket_index   SMALLINT NOT NULL,
    min_amount      NUMERIC(14,2) NOT NULL,
    max_amount      NUMERIC(14,2),
    rate_pct        NUMERIC(5,2) NOT NULL,
    minorant        NUMERIC(14,2) NOT NULL,
    effective_period DATERANGE NOT NULL,
    UNIQUE (org_id, bracket_index, effective_period)
);

CREATE TABLE IF NOT EXISTS core.contribution_rate (
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    code            TEXT NOT NULL,
    label_fr        TEXT NOT NULL,
    rate_pct        NUMERIC(7,4) NOT NULL,
    cap_amount      NUMERIC(14,2),
    party           TEXT NOT NULL CHECK (party IN ('employee','employer')),
    base_formula_code TEXT,                          -- soft FK (rules.formula has composite PK)
    effective_period DATERANGE NOT NULL,
    UNIQUE (org_id, code, effective_period)
);

-- =====================================================================
-- rules.* — formulas
-- =====================================================================

CREATE TABLE IF NOT EXISTS rules.formula (
    code            TEXT NOT NULL,
    version         INTEGER NOT NULL DEFAULT 1,
    description     TEXT,
    inputs          JSONB NOT NULL DEFAULT '[]'::jsonb,
    output_kind     TEXT NOT NULL CHECK (output_kind IN ('amount','rate','base','quantity','flag')),
    dsl_source      TEXT NOT NULL,
    compiled_ast    JSONB,
    effective_period DATERANGE NOT NULL,
    git_ref         TEXT,
    PRIMARY KEY (code, version)
);

-- NOTE: rules.formula has composite PK (code, version) so contribution_rate.base_formula_code
-- is intentionally a soft reference (no FK). Validated at application layer.

CREATE TABLE IF NOT EXISTS rules.formula_test (
    id              BIGSERIAL PRIMARY KEY,
    formula_code    TEXT NOT NULL,
    formula_version INTEGER NOT NULL,
    name            TEXT NOT NULL,
    inputs_json     JSONB NOT NULL,
    expected_output NUMERIC(14,4) NOT NULL,
    last_run_at     TIMESTAMPTZ,
    last_run_passed BOOLEAN,
    FOREIGN KEY (formula_code, formula_version) REFERENCES rules.formula(code, version)
);

CREATE TABLE IF NOT EXISTS rules.calculation_run (
    id              BIGSERIAL PRIMARY KEY,
    period_id       BIGINT NOT NULL,                  -- FK added later (pay.period)
    started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at     TIMESTAMPTZ,
    employees_count INTEGER,
    success_count   INTEGER,
    error_count     INTEGER,
    formula_versions JSONB NOT NULL DEFAULT '{}'::jsonb,
    triggered_by    TEXT NOT NULL,
    log_blob_id     UUID
);

-- =====================================================================
-- hr.* — persons & employment
-- =====================================================================

CREATE TABLE IF NOT EXISTS hr.person (
    id              BIGINT PRIMARY KEY,                -- = ex SCO_ID_HR
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    family_name     TEXT NOT NULL,
    first_name      TEXT NOT NULL,
    usual_name      TEXT,
    birth_date      DATE,
    birth_place     TEXT,
    gender          CHAR(1),                            -- NOTE: source uses '1'/'2'/NULL; kept loose
    cnss_number     TEXT,
    cnamgs_number   TEXT,
    nationality     CHAR(2),
    email           TEXT,
    phone           TEXT,
    address_line1   TEXT,
    address_line2   TEXT,
    city            TEXT,
    province        TEXT,
    country_code    CHAR(2),
    marital_status  TEXT
);

CREATE TABLE IF NOT EXISTS hr.employee (
    id              BIGINT PRIMARY KEY REFERENCES hr.person,
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    legal_entity_id SMALLINT REFERENCES core.legal_entity,
    matricule       TEXT UNIQUE NOT NULL,
    first_hire_date DATE,                              -- NOTE: nullable to absorb gaps in source
    seniority_date  DATE,
    contract_type   TEXT,                              -- NOTE: kept loose; many legacy values
    nb_dependents_spouse  SMALLINT NOT NULL DEFAULT 0,
    nb_dependents_child   SMALLINT NOT NULL DEFAULT 0,
    fiscal_parts          NUMERIC(4,1)
                          GENERATED ALWAYS AS
                          (1 + nb_dependents_spouse + nb_dependents_child*0.5) STORED,
    status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','suspended','terminated')),
    termination_date DATE
);

CREATE TABLE IF NOT EXISTS hr.assignment (
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    job_id          BIGINT REFERENCES core.job,
    work_unit_id    BIGINT REFERENCES core.work_unit,
    manager_id      BIGINT REFERENCES hr.employee,
    cost_center     TEXT,
    location        TEXT,
    csp_code        TEXT REFERENCES core.csp,
    cat_conv_id     SMALLINT REFERENCES core.collective_agreement_category,
    echelon         SMALLINT,
    base_salary     NUMERIC(14,2),
    base_salary_grid_id BIGINT REFERENCES core.salary_grid,
    fte_ratio       NUMERIC(5,4) NOT NULL DEFAULT 1.0,
    effective_period DATERANGE NOT NULL,
    EXCLUDE USING gist (employee_id WITH =, effective_period WITH &&)
);

CREATE TABLE IF NOT EXISTS hr.bank_account (
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    bank_code       TEXT,
    bank_name       TEXT,
    branch_code     TEXT,
    iban            TEXT,
    rib             TEXT,
    holder_name     TEXT,
    is_primary      BOOLEAN NOT NULL DEFAULT TRUE,
    effective_period DATERANGE NOT NULL DEFAULT daterange(CURRENT_DATE, NULL)
);

-- =====================================================================
-- time_.* — calendar, presence, absences
-- =====================================================================

CREATE TABLE IF NOT EXISTS time_.calendar_day (
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    cal_date        DATE NOT NULL,
    is_working_day  BOOLEAN NOT NULL,
    is_holiday      BOOLEAN NOT NULL DEFAULT FALSE,
    holiday_label   TEXT,
    PRIMARY KEY (org_id, cal_date)
);

CREATE TABLE IF NOT EXISTS time_.work_hours (
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    work_date       DATE NOT NULL,
    hours_planned   NUMERIC(6,2) NOT NULL DEFAULT 0,
    hours_worked    NUMERIC(6,2) NOT NULL DEFAULT 0,
    UNIQUE (employee_id, work_date)
);

CREATE TABLE IF NOT EXISTS time_.overtime (
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    work_date       DATE NOT NULL,
    rate_code       TEXT NOT NULL,
    hours           NUMERIC(6,2) NOT NULL
);
CREATE INDEX IF NOT EXISTS overtime_employee_date_idx ON time_.overtime (employee_id, work_date);

CREATE TABLE IF NOT EXISTS time_.absence (
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    absence_type    TEXT NOT NULL,
    period          DATERANGE NOT NULL,
    days_count      NUMERIC(6,2) NOT NULL,
    is_paid         BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS absence_employee_idx ON time_.absence (employee_id);

CREATE TABLE IF NOT EXISTS time_.leave_balance (
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    leave_type      TEXT NOT NULL,
    accrued_days    NUMERIC(6,2) NOT NULL DEFAULT 0,
    used_days       NUMERIC(6,2) NOT NULL DEFAULT 0,
    balance_days    NUMERIC(6,2) GENERATED ALWAYS AS (accrued_days - used_days) STORED,
    as_of_date      DATE NOT NULL,
    UNIQUE (employee_id, leave_type, as_of_date)
);

-- =====================================================================
-- pay.* — payroll
-- =====================================================================

CREATE TABLE IF NOT EXISTS pay.rubrique (
    code            TEXT PRIMARY KEY,
    label_fr        TEXT NOT NULL,
    label_en        TEXT,
    classification  TEXT NOT NULL CHECK (classification IN
                       ('GAIN_IMP','GAIN_NIMP','RET_LEGALE','RET_VOLONT',
                        'COT_PATR','COT_SAL','TOTAL','INFO')),
    template        TEXT NOT NULL CHECK (template IN
                       ('amount','right_amount','base_rate','right_base_rate',
                        'right_base_split','right_base_rate_fte','count_rate',
                        'base_to_amount_formula')),
    display_order   INTEGER NOT NULL DEFAULT 0,
    print_on_payslip BOOLEAN NOT NULL DEFAULT TRUE,
    section         TEXT NOT NULL DEFAULT 'GAIN_IMP'
                    CHECK (section IN ('GAIN_IMP','GAIN_NIMP','COT_SAL','IRPP','RET','COT_PATR','RECAP','INFO')),
    legacy_codes    TEXT[],
    formula_code    TEXT,                              -- soft FK to rules.formula
    effective_period DATERANGE NOT NULL DEFAULT daterange(CURRENT_DATE, NULL)
);

CREATE TABLE IF NOT EXISTS pay.period (
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    legal_entity_id SMALLINT REFERENCES core.legal_entity,
    label           TEXT NOT NULL,
    frequency       TEXT NOT NULL DEFAULT 'monthly',
    period_start    DATE NOT NULL,
    period_end      DATE NOT NULL,
    pay_date        DATE NOT NULL,
    cutoff_date     DATE,
    status          TEXT NOT NULL DEFAULT 'closed'
                    CHECK (status IN ('open','calculating','calculated','closed','reopened')),
    closed_at       TIMESTAMPTZ,
    closed_by       TEXT,
    UNIQUE (org_id, legal_entity_id, period_start, period_end, frequency)
);

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'calc_run_period_fk') THEN
        ALTER TABLE rules.calculation_run ADD CONSTRAINT calc_run_period_fk FOREIGN KEY (period_id) REFERENCES pay.period;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS pay.period_input (
    id              BIGSERIAL PRIMARY KEY,
    period_id       BIGINT NOT NULL REFERENCES pay.period,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    rubrique_code   TEXT NOT NULL REFERENCES pay.rubrique,
    base            NUMERIC(14,4),
    rate            NUMERIC(10,6),
    amount          NUMERIC(14,2),
    quantity        NUMERIC(10,4),
    note            TEXT,
    UNIQUE (period_id, employee_id, rubrique_code)
);

CREATE TABLE IF NOT EXISTS pay.payslip (
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    period_id       BIGINT NOT NULL REFERENCES pay.period,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    bulletin_no     TEXT,                              -- NOTE: nullable; not all legacy rows have one
    matricule       TEXT NOT NULL,
    full_name       TEXT NOT NULL,
    college         TEXT,                              -- NOTE: widened from CHAR(1) (legacy values longer)
    csp_code        TEXT,
    cat_conv_id     SMALLINT,
    echelon         SMALLINT,
    work_unit_code  TEXT,
    direction_code  TEXT,
    service_code    TEXT,
    fiscal_parts    NUMERIC(4,1),
    total_brut          NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_cot_sal       NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_irpp          NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_nimp          NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_retenues      NUMERIC(14,2) NOT NULL DEFAULT 0,
    net_imposable       NUMERIC(14,2) NOT NULL DEFAULT 0,
    net_a_payer         NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_cot_patr      NUMERIC(14,2) NOT NULL DEFAULT 0,
    status          TEXT NOT NULL DEFAULT 'validated'
                    CHECK (status IN ('draft','validated','paid','cancelled')),
    calculated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    calculated_by   TEXT NOT NULL DEFAULT 'etl',
    validated_at    TIMESTAMPTZ,
    validated_by    TEXT,
    paid_at         TIMESTAMPTZ,
    pdf_blob_id     UUID,
    UNIQUE (period_id, employee_id)
);
CREATE INDEX IF NOT EXISTS payslip_employee_idx ON pay.payslip (employee_id);
CREATE INDEX IF NOT EXISTS payslip_period_idx ON pay.payslip (period_id);
CREATE UNIQUE INDEX IF NOT EXISTS payslip_bulletin_no_uk
    ON pay.payslip (bulletin_no) WHERE bulletin_no IS NOT NULL;

CREATE TABLE IF NOT EXISTS pay.payslip_line (
    id              BIGSERIAL PRIMARY KEY,
    payslip_id      BIGINT NOT NULL REFERENCES pay.payslip ON DELETE CASCADE,
    rubrique_code   TEXT NOT NULL REFERENCES pay.rubrique,
    base            NUMERIC(20,4),                     -- NOTE: widened from (14,4) to absorb large bases
    rate            NUMERIC(18,6),                     -- NOTE: widened from (10,6) for rates like 34832.5
    quantity        NUMERIC(14,4),
    amount          NUMERIC(20,2) NOT NULL DEFAULT 0,
    sign            SMALLINT NOT NULL DEFAULT 1 CHECK (sign IN (-1, 1)),
    slice_kind      TEXT NOT NULL DEFAULT 'current'
                    CHECK (slice_kind IN ('current','retro')),
    original_period_id BIGINT REFERENCES pay.period,
    display_order   INTEGER NOT NULL DEFAULT 0,
    section         TEXT NOT NULL CHECK (section IN
                       ('GAIN_IMP','GAIN_NIMP','COT_SAL','IRPP','RET','COT_PATR','RECAP','INFO'))
);
CREATE INDEX IF NOT EXISTS payslip_line_payslip_idx ON pay.payslip_line (payslip_id);
CREATE INDEX IF NOT EXISTS payslip_line_rubrique_idx ON pay.payslip_line (rubrique_code);

CREATE TABLE IF NOT EXISTS pay.cumul_das (
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    fiscal_year     SMALLINT NOT NULL,
    rubrique_code   TEXT NOT NULL REFERENCES pay.rubrique,
    cumulative_amount NUMERIC(14,2) NOT NULL,
    last_period_id  BIGINT REFERENCES pay.period,
    UNIQUE (employee_id, fiscal_year, rubrique_code)
);

CREATE TABLE IF NOT EXISTS pay.payment_batch (
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    period_id       BIGINT NOT NULL REFERENCES pay.period,
    bank_code       TEXT NOT NULL,
    file_format     TEXT NOT NULL,
    total_amount    NUMERIC(16,2) NOT NULL,
    item_count      INTEGER NOT NULL,
    status          TEXT NOT NULL DEFAULT 'draft',
    file_blob_id    UUID,
    transmitted_at  TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS pay.payment (
    id              BIGSERIAL PRIMARY KEY,
    payslip_id      BIGINT NOT NULL REFERENCES pay.payslip,
    batch_id        BIGINT REFERENCES pay.payment_batch,
    bank_account_id BIGINT REFERENCES hr.bank_account,
    amount          NUMERIC(14,2) NOT NULL,
    payment_date    DATE NOT NULL,
    status          TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS pay.gl_account (
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    code            TEXT UNIQUE NOT NULL,
    label_fr        TEXT NOT NULL,
    type            TEXT NOT NULL CHECK (type IN ('asset','liability','equity','revenue','expense'))
);

CREATE TABLE IF NOT EXISTS pay.gl_posting (
    id              BIGSERIAL PRIMARY KEY,
    period_id       BIGINT NOT NULL REFERENCES pay.period,
    payslip_id      BIGINT REFERENCES pay.payslip,
    account_id      BIGINT NOT NULL REFERENCES pay.gl_account,
    debit_amount    NUMERIC(14,2) NOT NULL DEFAULT 0,
    credit_amount   NUMERIC(14,2) NOT NULL DEFAULT 0,
    cost_center     TEXT,
    work_unit_code  TEXT,
    posted_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (debit_amount = 0 OR credit_amount = 0)
);

-- =====================================================================
-- legacy_compat — placeholder; populated after ETL completes.
-- =====================================================================
-- (views are generated by tools/build_legacy_view.py once payslip data is in)

-- =====================================================================
-- Audit notice
-- =====================================================================
-- System-versioning will be added via the temporal_tables extension in a
-- follow-up migration; not required for the initial restore.
