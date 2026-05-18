# SEEG Payroll & HR — New Architecture Design

**Compiled:** May 2026
**Companion to:** [SEEG_DB_REPORT.md](SEEG_DB_REPORT.md)
**Scope:** Target architecture for the migration from META4-PeopleNet
(Oracle, schema `M4PROD72`) to a modern stack:

- **Database:** PostgreSQL 16+
- **Frontend:** Node.js (Next.js / React)
- **Backend:** Multi-threaded C++ application
- **Migration constraint:** existing reports (paie, GL postings, états
  réglementaires) must remain valid.

---

## 0. Guiding principles

| # | Principle |
|---|---|
| 1 | **Single source of truth.** Every payroll value is stored exactly once; aggregates are views/materialized-views, not stored. |
| 2 | **Bitemporal everything that matters.** Effective time (when the fact applies) + transaction time (when it was recorded). Use `tstzrange` + `system_versioning` triggers. |
| 3 | **Normalized payslip.** Replace the 679-column `M4SFR_AC_HR_PERIOD` with a `payslip` header + `payslip_line` row-per-rubrique. |
| 4 | **Rappels are first-class.** Modeled as additional payslip lines linked back to the original period. |
| 5 | **External rule engine.** Formulas in a dedicated DSL, executed by the C++ engine, versioned in Git, hot-reloadable. |
| 6 | **Reference data first.** 26 cat-conv, 267 échelons, IRPP barème, calendar — frozen during cut-over and audited. |
| 7 | **The 6 reproduced bulletins are the regression baseline.** Every formula change re-renders them to the franc. |
| 8 | **Backward-compatibility view layer.** A read-only schema `legacy_compat` exposes views named like the old `M4*` tables for existing reports/exports. |
| 9 | **Multi-tenant ready.** `org_id` on every operational row + Row-Level Security policies. |
|10 | **No magic.** No CLOBs of byte-code; no 7-language denorm columns; no soft-FKs. |

---

## 1. Database — PostgreSQL schema

### 1.1  Schema layout

```
seeg_db
├── core            -- reference data (slow-changing, audited)
├── hr              -- persons, employees, contracts, org structure
├── time            -- calendar, presence, absences, overtime, leave
├── pay             -- rubriques, periods, payslips, payments, GL
├── rules           -- formula DSL definitions (versioned)
├── audit           -- system-versioned shadow tables (auto-managed)
├── legacy_compat   -- read-only views matching old M4* names
└── reporting       -- materialized views for dashboards / exports
```

Conventions for every operational table:
- `id BIGSERIAL PRIMARY KEY`
- `org_id SMALLINT NOT NULL DEFAULT 1` (tenant)
- `effective_period TSTZRANGE NOT NULL DEFAULT tstzrange(now(), null)`
- `recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- `recorded_by TEXT NOT NULL`
- soft-delete = upper bound on `effective_period`
- triggers replicate every change into `audit.<table>` (system-versioning)
- exclusion constraint guarantees no overlap of `effective_period` for the
  same business key

### 1.2  Reference data (`core`)

Small, slow, governed; loaded first, frozen during cut-over.

```sql
CREATE TABLE core.organization (
    id              SMALLINT PRIMARY KEY,
    code            TEXT UNIQUE NOT NULL,        -- '0001'
    name            TEXT NOT NULL,
    base_currency   CHAR(3) NOT NULL DEFAULT 'XAF'
);

CREATE TABLE core.legal_entity (
    id              SMALLINT PRIMARY KEY,
    org_id          SMALLINT NOT NULL REFERENCES core.organization,
    code            TEXT UNIQUE NOT NULL,        -- 'SEEG'
    name            TEXT NOT NULL
);

CREATE TABLE core.work_unit (              -- ex STD_WORK_UNIT (hierarchical)
    id              BIGINT PRIMARY KEY,
    org_id          SMALLINT NOT NULL,
    code            TEXT NOT NULL,               -- 'AP00072'
    name            TEXT NOT NULL,
    parent_id       BIGINT REFERENCES core.work_unit,
    direction_code  TEXT,                        -- 'AP', 'DCM', ...
    service_code    TEXT,
    province_code   TEXT,
    UNIQUE (org_id, code)
);

CREATE TABLE core.collective_agreement_category (   -- ex M4SFR_X_CAT_LAB_AG
    id              SMALLINT PRIMARY KEY,            -- 1..7
    code            TEXT UNIQUE NOT NULL,
    label_fr        TEXT NOT NULL
);

CREATE TABLE core.csp (                              -- Collège: E/M/C and CSP
    code            CHAR(2) PRIMARY KEY,             -- 'E','M','C','MS','CSUP'…
    college         CHAR(1) NOT NULL,                -- 'E','M','C'
    label_fr        TEXT NOT NULL
);

CREATE TABLE core.salary_grid (                      -- replaces M4CGA_H_ECHELON
    id              BIGSERIAL PRIMARY KEY,
    csp_code        CHAR(2) NOT NULL REFERENCES core.csp,
    echelon         SMALLINT NOT NULL,               -- 1..14
    cat_conv_id     SMALLINT REFERENCES core.collective_agreement_category,
    base_salary     NUMERIC(14,2) NOT NULL,
    effective_period TSTZRANGE NOT NULL,
    EXCLUDE USING gist (csp_code WITH =, echelon WITH =,
                        cat_conv_id WITH =, effective_period WITH &&)
);

CREATE TABLE core.job (                              -- ex STD_JOB / M4CGA_CAT_EMPLOI
    id              BIGSERIAL PRIMARY KEY,
    code            TEXT UNIQUE NOT NULL,
    label_fr        TEXT NOT NULL,
    csp_code        CHAR(2) REFERENCES core.csp
);

CREATE TABLE core.currency (
    code            CHAR(3) PRIMARY KEY,             -- 'XAF', 'EUR', 'USD'
    name            TEXT NOT NULL,
    decimals        SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE core.exchange_rate (
    base_code       CHAR(3) REFERENCES core.currency,
    quote_code      CHAR(3) REFERENCES core.currency,
    rate            NUMERIC(20,8) NOT NULL,
    effective_period TSTZRANGE NOT NULL,
    PRIMARY KEY (base_code, quote_code, effective_period)
);

CREATE TABLE core.tax_irpp_bracket (                 -- ex M4CGA_H_BAR_IRPP
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL,
    bracket_index   SMALLINT NOT NULL,               -- 0..7 (active barème)
    min_amount      NUMERIC(14,2) NOT NULL,
    max_amount      NUMERIC(14,2),                   -- NULL = ∞
    rate_pct        NUMERIC(5,2) NOT NULL,
    minorant        NUMERIC(14,2) NOT NULL,
    effective_period TSTZRANGE NOT NULL,
    UNIQUE (org_id, bracket_index, effective_period)
);

CREATE TABLE core.contribution_rate (                -- CNSS, CNAMGS, TCS, FNH, CFP …
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL,
    code            TEXT NOT NULL,                   -- 'CNSS_EMP','CNSS_PAT','CNAMGS_EMP'…
    label_fr        TEXT NOT NULL,
    rate_pct        NUMERIC(7,4) NOT NULL,
    cap_amount      NUMERIC(14,2),                   -- assiette plafonnée (NULL = sans cap)
    party           TEXT NOT NULL CHECK (party IN ('employee','employer')),
    base_formula_code TEXT NOT NULL REFERENCES rules.formula(code),
    effective_period TSTZRANGE NOT NULL,
    UNIQUE (org_id, code, effective_period)
);
```

### 1.3  Persons & employment (`hr`)

Single employee key (`employee_id`) — confirmed in the source as
`STD_ID_PERSON = STD_ID_HR = SCO_ID_HR`.

```sql
CREATE TABLE hr.person (
    id              BIGINT PRIMARY KEY,              -- = ex SCO_ID_HR (8141, …)
    org_id          SMALLINT NOT NULL,
    family_name     TEXT NOT NULL,
    first_name      TEXT NOT NULL,
    usual_name      TEXT,
    birth_date      DATE,
    birth_place     TEXT,
    gender          CHAR(1) CHECK (gender IN ('1','2','U')),
    cnss_number     TEXT,
    cnamgs_number   TEXT,
    nationality     CHAR(2),
    -- contact details broken out properly
    email           TEXT,
    phone           TEXT,
    address_line1   TEXT,
    address_line2   TEXT,
    city            TEXT,
    province        TEXT,
    country_code    CHAR(2)
);

CREATE TABLE hr.employee (                           -- one row per employee
    id              BIGINT PRIMARY KEY REFERENCES hr.person,
    org_id          SMALLINT NOT NULL,
    legal_entity_id SMALLINT NOT NULL REFERENCES core.legal_entity,
    matricule       TEXT UNIQUE NOT NULL,            -- visible "matricule"
    first_hire_date DATE NOT NULL,
    seniority_date  DATE NOT NULL,
    contract_type   TEXT NOT NULL CHECK (contract_type IN ('CDI','CDD','STA','APP','OTHER')),
    nb_dependents_spouse  SMALLINT NOT NULL DEFAULT 0,  -- ex CGA_NB_CONJOINT
    nb_dependents_child   SMALLINT NOT NULL DEFAULT 0,  -- ex CGA_NB_ENFANT
    fiscal_parts          NUMERIC(4,1) GENERATED ALWAYS AS
                          (1 + nb_dependents_spouse + nb_dependents_child*0.5) STORED,
    status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','terminated')),
    termination_date DATE
);

-- Effective-dated assignment: 8-way denorm split out into proper relations
CREATE TABLE hr.assignment (                         -- ex M4SCO_HR_ROLE (split)
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    job_id          BIGINT REFERENCES core.job,
    work_unit_id    BIGINT REFERENCES core.work_unit,
    manager_id      BIGINT REFERENCES hr.employee,
    cost_center     TEXT,
    location        TEXT,
    csp_code        CHAR(2) NOT NULL REFERENCES core.csp,
    cat_conv_id     SMALLINT REFERENCES core.collective_agreement_category,
    echelon         SMALLINT NOT NULL,
    base_salary     NUMERIC(14,2) NOT NULL,          -- snapshot
    base_salary_grid_id BIGINT REFERENCES core.salary_grid,
    fte_ratio       NUMERIC(5,4) NOT NULL DEFAULT 1.0,
    effective_period TSTZRANGE NOT NULL,
    EXCLUDE USING gist (employee_id WITH =, effective_period WITH &&)
);

CREATE TABLE hr.bank_account (                       -- ex M4SCO_PERSON_BANK
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    bank_code       TEXT NOT NULL,
    bank_name       TEXT,
    branch_code     TEXT,
    iban            TEXT,
    rib             TEXT,
    holder_name     TEXT,
    is_primary      BOOLEAN NOT NULL DEFAULT TRUE,
    effective_period TSTZRANGE NOT NULL
);
```

### 1.4  Time & absences (`time`)

```sql
CREATE TABLE time.calendar_day (
    org_id          SMALLINT NOT NULL,
    cal_date        DATE NOT NULL,
    is_working_day  BOOLEAN NOT NULL,
    is_holiday      BOOLEAN NOT NULL,
    holiday_label   TEXT,
    PRIMARY KEY (org_id, cal_date)
);

CREATE TABLE time.work_hours (                       -- ex M4SFR_H_HR_WKH
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL,
    work_date       DATE NOT NULL,
    hours_planned   NUMERIC(6,2) NOT NULL,
    hours_worked    NUMERIC(6,2) NOT NULL,
    UNIQUE (employee_id, work_date)
);

CREATE TABLE time.overtime (                         -- ex M4SFR_H_HR_OVERTIM
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL,
    work_date       DATE NOT NULL,
    rate_code       TEXT NOT NULL,                   -- '115','135','140','160','225','325'…
    hours           NUMERIC(6,2) NOT NULL
);

CREATE TABLE time.absence (                          -- ex M4SCO_INCIDEN_PER
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL,
    absence_type    TEXT NOT NULL,                   -- 'CP','MAL','MAT','AUTH','UNAUTH'
    period          DATERANGE NOT NULL,
    days_count      NUMERIC(6,2) NOT NULL,
    is_paid         BOOLEAN NOT NULL,
    EXCLUDE USING gist (employee_id WITH =, absence_type WITH =, period WITH &&)
);

CREATE TABLE time.leave_balance (                    -- ex M4SCO_LN_QUOTAS
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL,
    leave_type      TEXT NOT NULL,
    accrued_days    NUMERIC(6,2) NOT NULL,
    used_days       NUMERIC(6,2) NOT NULL,
    balance_days    NUMERIC(6,2) GENERATED ALWAYS AS (accrued_days - used_days) STORED,
    as_of_date      DATE NOT NULL
);
```

### 1.5  Payroll model (`pay`) — the heart of the migration

```sql
-- Rubrique catalog (replaces M4RCH_PAYROLL_ITEM + M4RCH_PI_TEMPLATES)
CREATE TABLE pay.rubrique (
    code            TEXT PRIMARY KEY,                -- 'SAL_BASE','ANC','PRM_ASSIDU','CNSS_EMP'…
    label_fr        TEXT NOT NULL,
    label_en        TEXT,
    classification  TEXT NOT NULL CHECK (classification IN
                       ('GAIN_IMP','GAIN_NIMP','RET_LEGALE','RET_VOLONT',
                        'COT_PATR','COT_SAL','TOTAL','INFO')),
    template        TEXT NOT NULL CHECK (template IN
                       ('amount','right_amount','base_rate','right_base_rate',
                        'right_base_split','right_base_rate_fte','count_rate',
                        'base_to_amount_formula')),
    display_order   INTEGER NOT NULL,
    print_on_payslip BOOLEAN NOT NULL DEFAULT TRUE,
    legacy_codes    TEXT[],                          -- ['CGA_BAS_ANC','CGA_RTE_ANC','CGA_MNT_ANC']
    formula_code    TEXT REFERENCES rules.formula(code),
    effective_period TSTZRANGE NOT NULL DEFAULT tstzrange(now(), null)
);

-- Period registry (replaces M4SCO_HT_PAYS) — small, audited
CREATE TABLE pay.period (
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL,
    legal_entity_id SMALLINT NOT NULL REFERENCES core.legal_entity,
    label           TEXT NOT NULL,                   -- 'Février 2026'
    frequency       TEXT NOT NULL CHECK (frequency IN ('monthly','bi-weekly','weekly')),
    period_start    DATE NOT NULL,
    period_end      DATE NOT NULL,
    pay_date        DATE NOT NULL,
    cutoff_date     DATE NOT NULL,
    status          TEXT NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open','calculating','calculated','closed','reopened')),
    closed_at       TIMESTAMPTZ,
    closed_by       TEXT,
    UNIQUE (org_id, legal_entity_id, period_start, period_end, frequency)
);

-- Variable inputs ("éléments variables") for a period.
-- Empty for SEEG today, but kept for future overrides.
CREATE TABLE pay.period_input (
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

-- Bulletin (header) — one per (employee, period). Rappels = additional lines.
CREATE TABLE pay.payslip (
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL,
    period_id       BIGINT NOT NULL REFERENCES pay.period,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    bulletin_no     TEXT UNIQUE NOT NULL,            -- '1018849'
    -- Identification snapshot (frozen at calc time)
    matricule       TEXT NOT NULL,
    full_name       TEXT NOT NULL,
    college         CHAR(1) NOT NULL,
    csp_code        CHAR(2) NOT NULL,
    cat_conv_id     SMALLINT,
    echelon         SMALLINT NOT NULL,
    work_unit_code  TEXT NOT NULL,
    direction_code  TEXT,
    service_code    TEXT,
    fiscal_parts    NUMERIC(4,1) NOT NULL,
    -- Totals (denormalized for speed; recomputable from lines)
    total_brut          NUMERIC(14,2) NOT NULL,
    total_cot_sal       NUMERIC(14,2) NOT NULL,
    total_irpp          NUMERIC(14,2) NOT NULL,
    total_nimp          NUMERIC(14,2) NOT NULL,
    total_retenues      NUMERIC(14,2) NOT NULL,
    net_imposable       NUMERIC(14,2) NOT NULL,
    net_a_payer         NUMERIC(14,2) NOT NULL,
    total_cot_patr      NUMERIC(14,2) NOT NULL,
    -- Lifecycle
    status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','validated','paid','cancelled')),
    calculated_at   TIMESTAMPTZ NOT NULL,
    calculated_by   TEXT NOT NULL,
    validated_at    TIMESTAMPTZ,
    validated_by    TEXT,
    paid_at         TIMESTAMPTZ,
    pdf_blob_id     UUID,                            -- pointer to S3/MinIO
    UNIQUE (period_id, employee_id)
);

-- One row per rubrique per slice. Rappels are extra rows linked to original period.
CREATE TABLE pay.payslip_line (
    id              BIGSERIAL PRIMARY KEY,
    payslip_id      BIGINT NOT NULL REFERENCES pay.payslip ON DELETE CASCADE,
    rubrique_code   TEXT NOT NULL REFERENCES pay.rubrique,
    -- The amount-trio
    base            NUMERIC(14,4),
    rate            NUMERIC(10,6),
    quantity        NUMERIC(10,4),
    amount          NUMERIC(14,2) NOT NULL DEFAULT 0,
    sign            SMALLINT NOT NULL DEFAULT 1 CHECK (sign IN (-1, 1)),
    -- Slice info: NULL = current month, else original period being adjusted
    slice_kind      TEXT NOT NULL DEFAULT 'current'
                    CHECK (slice_kind IN ('current','retro')),
    original_period_id BIGINT REFERENCES pay.period,  -- for rappels
    -- Display
    display_order   INTEGER NOT NULL,
    section         TEXT NOT NULL CHECK (section IN
                      ('GAIN_IMP','GAIN_NIMP','COT_SAL','IRPP','RET','COT_PATR','RECAP'))
);

CREATE INDEX ON pay.payslip_line (payslip_id);
CREATE INDEX ON pay.payslip_line (rubrique_code);

-- Cumuls annuels DAS (declarative annual)
CREATE TABLE pay.cumul_das (
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL,
    fiscal_year     SMALLINT NOT NULL,
    rubrique_code   TEXT NOT NULL REFERENCES pay.rubrique,
    cumulative_amount NUMERIC(14,2) NOT NULL,
    last_period_id  BIGINT REFERENCES pay.period,
    UNIQUE (employee_id, fiscal_year, rubrique_code)
);

-- Disbursement
CREATE TABLE pay.payment_batch (                     -- ex M4SCO_PAYMEN_ORDER
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL,
    period_id       BIGINT NOT NULL REFERENCES pay.period,
    bank_code       TEXT NOT NULL,
    file_format     TEXT NOT NULL,                   -- 'SCT','SEPA','BANK_GAB_FORMAT_X'
    total_amount    NUMERIC(16,2) NOT NULL,
    item_count      INTEGER NOT NULL,
    status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','transmitted','acknowledged','rejected')),
    file_blob_id    UUID,
    transmitted_at  TIMESTAMPTZ
);

CREATE TABLE pay.payment (                           -- ex M4SCO_PAYMENT
    id              BIGSERIAL PRIMARY KEY,
    payslip_id      BIGINT NOT NULL REFERENCES pay.payslip,
    batch_id        BIGINT REFERENCES pay.payment_batch,
    bank_account_id BIGINT NOT NULL REFERENCES hr.bank_account,
    amount          NUMERIC(14,2) NOT NULL,
    payment_date    DATE NOT NULL,
    status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','sent','acknowledged','failed'))
);

-- GL postings (replaces M4SCO_GL_*)
CREATE TABLE pay.gl_account (
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL,
    code            TEXT UNIQUE NOT NULL,
    label_fr        TEXT NOT NULL,
    type            TEXT NOT NULL CHECK (type IN ('asset','liability','equity','revenue','expense'))
);

CREATE TABLE pay.gl_posting (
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
```

### 1.6  Rule engine (`rules`)

```sql
CREATE TABLE rules.formula (
    code            TEXT PRIMARY KEY,                 -- 'CNSS_EMP_AMOUNT','IRPP_TOTAL'
    description     TEXT,
    inputs          JSONB NOT NULL,                   -- declared inputs ["base","rate"]
    output_kind     TEXT NOT NULL CHECK (output_kind IN ('amount','rate','base','quantity','flag')),
    -- DSL source (a small typed expression language; see §1.7)
    dsl_source      TEXT NOT NULL,
    compiled_ast    JSONB,                            -- parsed AST; cached for runtime
    -- Versioning
    version         INTEGER NOT NULL DEFAULT 1,
    effective_period TSTZRANGE NOT NULL,
    git_ref         TEXT,                             -- commit SHA where it was authored
    UNIQUE (code, version, effective_period)
);

CREATE TABLE rules.formula_test (                    -- regression fixtures
    id              BIGSERIAL PRIMARY KEY,
    formula_code    TEXT NOT NULL REFERENCES rules.formula(code),
    name            TEXT NOT NULL,
    inputs_json     JSONB NOT NULL,
    expected_output NUMERIC(14,4) NOT NULL,
    last_run_at     TIMESTAMPTZ,
    last_run_passed BOOLEAN
);

CREATE TABLE rules.calculation_run (                 -- audit trail
    id              BIGSERIAL PRIMARY KEY,
    period_id       BIGINT NOT NULL REFERENCES pay.period,
    started_at      TIMESTAMPTZ NOT NULL,
    finished_at     TIMESTAMPTZ,
    employees_count INTEGER,
    success_count   INTEGER,
    error_count     INTEGER,
    formula_versions JSONB NOT NULL,                  -- snapshot of all (code,version)
    triggered_by    TEXT NOT NULL,
    log_blob_id     UUID
);
```

### 1.7  Formula DSL (a tiny, typed expression language)

The DSL is **deliberately not Turing-complete** for individual formulas —
the engine controls dependency order, caps, and rounding. Only what's
necessary to express SEEG's rubriques.

Grammar (EBNF, simplified):

```ebnf
formula      = expr ;
expr         = literal | ident | binop | call | if_expr | let_expr ;
binop        = expr op expr ;
op           = "+" | "-" | "*" | "/" | "<" | "<=" | ">" | ">=" | "=" | "<>" | "and" | "or" ;
call         = ident "(" [ expr { "," expr } ] ")" ;
if_expr      = "if" expr "then" expr "else" expr ;
let_expr     = "let" ident "=" expr "in" expr ;
ident        = /[A-Z_][A-Z0-9_]*/ ;
literal      = number | string | boolean | date ;
```

Built-in functions (deliberately limited):
`min`, `max`, `cap(x, c)` (= `min(x, c)`), `round(x, n)`, `floor`, `ceil`,
`abs`, `coalesce`, `lookup_bracket(table, value)`,
`year_to_date(emp, rubrique)`, `pct(x, p)` (= `x * p / 100`).

**Examples** (porting the LN4 rules from §5.2 of the prior report):

```dsl
-- CNSS salariale
formula CNSS_EMP_AMOUNT:
  inputs base, rate
  output_kind amount
  source: round(base * rate, 0)

-- CNAMGS salariale (gated by contract type)
formula CNAMGS_EMP_AMOUNT:
  inputs base, rate, contract_type
  output_kind amount
  source: if contract_type = "CDI" or contract_type = "CDD"
          then round(base * rate, 0)
          else 0

-- IRPP / ISR (multi-bracket)
formula IRPP_AMOUNT:
  inputs gross_taxable, fiscal_parts, brackets
  output_kind amount
  source:
    let base_part = (gross_taxable * 0.80) / fiscal_parts in
    let bracket   = lookup_bracket(brackets, base_part) in
    round((base_part * bracket.rate_pct/100 - bracket.minorant) * fiscal_parts, 0)
```

The C++ engine compiles each formula to a small AST (`compiled_ast` JSONB)
and evaluates it inside a per-employee context. Re-compilation happens on
formula update; the AST is hot-reloaded by sending `SIGHUP` to the engine
or via API.

### 1.8  Audit / system versioning (`audit`)

For every operational table we keep a shadow with `valid_from` /
`valid_until` columns, populated by triggers. Implemented either via the
[`temporal_tables`](https://github.com/arkhipov/temporal_tables) extension
or hand-rolled triggers — choice deferred to implementation.

### 1.9  Backward-compatibility (`legacy_compat`)

Read-only **views** named like the old `M4*` tables, mapping the new
normalized data back to the old shape. This guarantees existing reports
keep working while they are gradually migrated.

```sql
CREATE VIEW legacy_compat.M4SCO_AC_HR_PERIOD AS
  SELECT
      p.org_id::text                  AS id_organization,
      e.id::text                      AS sco_id_hr,
      ps.id                           AS sco_or_hr_period,
      pe.pay_date                     AS sco_dt_pay,
      pe.period_start                 AS sco_dt_pay_start,
      pe.period_end                   AS sco_dt_pay_end,
      'XAF'                           AS id_currency,
      ps.net_a_payer                  AS sco_net,
      0                               AS sco_tot_earnings,        -- always 0 in source
      0                               AS sco_tot_deductions,
      ps.total_brut                   AS sfr_tot_gross_mont
  FROM pay.payslip ps
  JOIN pay.period pe ON pe.id = ps.period_id
  JOIN hr.employee e ON e.id = ps.employee_id
  JOIN core.organization p ON p.id = ps.org_id;

CREATE VIEW legacy_compat.M4SFR_AC_HR_PERIOD AS
  SELECT … (un-pivoting from payslip_line: column per CGA_BAS_/CGA_RTE_/CGA_MNT_*) …
```

The un-pivot is generated automatically from the `pay.rubrique.legacy_codes`
array: a script `tools/build_legacy_view.py` regenerates the view definition
on every rubrique change.

---

## 2. Migration strategy

### 2.1  Order of operations

```
Phase 1 — Schema bootstrap        (create new schemas, formulas, fixtures)
Phase 2 — Reference data ETL      (organization, jobs, work_unit, csp,
                                    salary_grid, IRPP, contribution_rate)
Phase 3 — Persons & employees     (hr.person, hr.employee, hr.assignment)
Phase 4 — Time history (light)    (only as far back as legally required, ~3y)
Phase 5 — Payslip back-fill       (un-pivot M4SFR_AC_HR_PERIOD into
                                    payslip + payslip_line, validating
                                    totals row-by-row)
Phase 6 — Parallel run            (calculate Mar/Apr/May 2026 in parallel
                                    on both systems; reconcile to the franc)
Phase 7 — Cut-over                (freeze old DB read-only; switch payment
                                    transmission to new system)
Phase 8 — Decommission            (legacy_compat views remain for 24 months
                                    to satisfy old reports)
```

### 2.2  Reconciliation rules (must be GREEN before cut-over)

For every (employee, period) tuple in the migration scope:

```
ASSERT new.payslip.net_a_payer = old.M4SCO_AC_HR_PERIOD.SCO_NET
ASSERT new.payslip.total_brut  = old.M4SFR_AC_HR_PERIOD.CGA_TOT_BRUT
ASSERT for each rubrique r:
        SUM(new.payslip_line WHERE rubrique_code=r) =
        old.M4SFR_AC_HR_PERIOD."CGA_MNT_<r>" (per legacy_codes mapping)
```

The 6 cnx2603 bulletins are the seed test set — the migration suite
expands to the full scope.

---

## 3. User stories (frontend)

### 3.1  Persona: Employee (self-service)

| ID | As a … | I want to … | So that … |
|---|---|---|---|
| E-01 | employee | view my current and past payslips | I can verify my salary |
| E-02 | employee | download my payslip as PDF | I can submit it to a bank or landlord |
| E-03 | employee | see year-to-date totals | I can plan taxes and savings |
| E-04 | employee | request a leave (CP, MAL, MAT) | I can be off work legally |
| E-05 | employee | see my leave balance | I know how many days I have left |
| E-06 | employee | update my bank account | my next pay goes to the right place |
| E-07 | employee | update my address / phone / family | HR has correct info |
| E-08 | employee | view my contract & job info (read-only) | I know my role / échelon |
| E-09 | employee | receive notifications (payslip available, leave decision) | I'm informed promptly |
| E-10 | employee | log in via SSO / 2FA | my data is secure |

### 3.2  Persona: Manager (line manager)

| ID | As a … | I want to … | So that … |
|---|---|---|---|
| M-01 | manager | approve / reject leave requests for my team | absences are controlled |
| M-02 | manager | see headcount & cost by my unit | I plan my budget |
| M-03 | manager | see absences calendar of my team | I plan workload |
| M-04 | manager | submit overtime declarations | team is paid correctly |

### 3.3  Persona: HR personnel (gestionnaire de paie)

| ID | As a … | I want to … | So that … |
|---|---|---|---|
| HR-01 | HR | open / close a payroll period | the engine knows when to run |
| HR-02 | HR | enter variable inputs (bonuses, deductions) | exceptional cases are handled |
| HR-03 | HR | trigger a payroll calculation run | bulletins are produced |
| HR-04 | HR | see calculation logs and errors | I can fix issues |
| HR-05 | HR | validate (or reject) computed payslips | only correct slips are paid |
| HR-06 | HR | trigger a rappel for a past period | retro-adjustments are handled |
| HR-07 | HR | onboard a new employee (matricule, contract, role, bank) | new hires are paid on time |
| HR-08 | HR | terminate an employee (end-of-contract calculations) | exit pay is correct |
| HR-09 | HR | mass-assign collective increases | annual indexation is applied |
| HR-10 | HR | export payment batches (bank file) | salaries are disbursed |
| HR-11 | HR | export DAS / cumul reports for tax authorities | regulatory compliance |
| HR-12 | HR | search employees by any field | I can locate records fast |

### 3.4  Persona: HR admin (paramétreur paie)

| ID | As an … | I want to … | So that … |
|---|---|---|---|
| HRA-01 | HR admin | create / version a rubrique | new pay elements are deployable |
| HRA-02 | HR admin | edit a formula in the DSL | rules evolve with regulation |
| HRA-03 | HR admin | run formula unit tests before activation | no formula goes live un-tested |
| HRA-04 | HR admin | update IRPP barème / contribution rates | tax / social changes are applied |
| HRA-05 | HR admin | promote a formula version with effective date | changes apply at the right time |
| HRA-06 | HR admin | rollback a formula version | mistakes can be reversed |
| HRA-07 | HR admin | schedule periodic batch jobs (cumul DAS, exports) | operations are automated |

### 3.5  Persona: Executive (direction)

| ID | As an … | I want to … | So that … |
|---|---|---|---|
| EX-01 | exec | see total monthly payroll cost (gross + employer) by direction | I track spending |
| EX-02 | exec | compare period-over-period evolution | I spot trends |
| EX-03 | exec | drill-down by collège / cat. conv. / direction / service | I understand cost drivers |
| EX-04 | exec | export an executive PDF dashboard | I share with the board |
| EX-05 | exec | see headcount evolution + turnover | I gauge HR health |
| EX-06 | exec | see anomaly alerts (overtime spike, error count) | I act on issues fast |

### 3.6  Persona: Auditor (read-only)

| ID | As an … | I want to … | So that … |
|---|---|---|---|
| AU-01 | auditor | see who validated every payslip and when | I verify segregation of duties |
| AU-02 | auditor | see the formula version used for any past payslip | I can reproduce calculations |
| AU-03 | auditor | export a sample period in a frozen format | I run external controls |
| AU-04 | auditor | see all changes to reference data over time | I trust the data |

### 3.7  Persona: System (operator)

| ID | As an … | I want to … | So that … |
|---|---|---|---|
| SY-01 | operator | monitor backend worker pool health | I keep the engine alive |
| SY-02 | operator | see queue depth for in-flight calculations | I scale workers appropriately |
| SY-03 | operator | restart a stuck worker | recovery is quick |
| SY-04 | operator | manage SSO / RBAC roles | access stays correct |

---

## 4. API design

REST-style HTTP/JSON for synchronous reads & small writes; **NATS / Kafka**
events for async work; **gRPC** for the hot path between the Node.js BFF and
the C++ backend.

### 4.1  Conventions

- Base URL: `/api/v1`
- Auth: Bearer JWT (OIDC). Roles: `employee`, `manager`, `hr`, `hr_admin`,
  `exec`, `auditor`, `system`.
- All money fields: integer `amount_xaf` or decimal string with 2 decimals.
- Dates: ISO-8601 (`2026-02-25`).
- Pagination: `?page=1&page_size=50` ; responses wrap data + `{total, page}`.
- Errors: RFC 7807 problem-json.
- Idempotency: `Idempotency-Key` header on all mutating endpoints.
- Rate limiting: 100 req/s per user; 1000 req/s per role `system`.

### 4.2  Auth

```
POST /api/v1/auth/login                  -- returns JWT (or redirects to OIDC)
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
GET  /api/v1/auth/me                     -- current user + roles
```

### 4.3  Employee self-service

```
GET  /api/v1/me/payslips                            -- list (pageable)
GET  /api/v1/me/payslips/{id}                       -- header + lines
GET  /api/v1/me/payslips/{id}/pdf                   -- bytes
GET  /api/v1/me/cumul-das?year=2026                 -- year-to-date totals
GET  /api/v1/me/leave-balance
POST /api/v1/me/leave-requests                      -- new request
GET  /api/v1/me/leave-requests
PUT  /api/v1/me/profile                             -- address, phone (HR-approved fields go through workflow)
PUT  /api/v1/me/bank-account
```

### 4.4  HR — employees

```
GET  /api/v1/employees?q=&unit=&status=             -- search
POST /api/v1/employees                              -- onboard
GET  /api/v1/employees/{id}
PUT  /api/v1/employees/{id}
POST /api/v1/employees/{id}/assignments             -- new assignment slice
PUT  /api/v1/employees/{id}/assignments/{aid}
DELETE /api/v1/employees/{id}/assignments/{aid}     -- soft-delete (closes effective_period)
POST /api/v1/employees/{id}/terminate               -- triggers end-of-contract calc
GET  /api/v1/employees/{id}/payslips
GET  /api/v1/employees/{id}/audit                   -- system-versioned history
```

### 4.5  HR — periods & payroll

```
GET  /api/v1/periods?status=open
POST /api/v1/periods                                -- declare new period
PUT  /api/v1/periods/{id}                           -- update dates
POST /api/v1/periods/{id}/close
POST /api/v1/periods/{id}/reopen

POST /api/v1/periods/{id}/inputs                    -- bulk variable inputs
GET  /api/v1/periods/{id}/inputs

POST /api/v1/periods/{id}/calculations              -- enqueue full calc
POST /api/v1/periods/{id}/calculations:single       -- single employee
GET  /api/v1/calculations/{run_id}                  -- progress & status
GET  /api/v1/calculations/{run_id}/errors           -- errors stream

GET  /api/v1/periods/{id}/payslips                  -- list
POST /api/v1/payslips/{id}:validate
POST /api/v1/payslips/{id}:reject                   -- back to draft
POST /api/v1/payslips/{id}:cancel                   -- only if not paid

POST /api/v1/periods/{id}/rappels                   -- create retro adjustments
```

### 4.6  HR — payments

```
POST /api/v1/periods/{id}/payment-batches           -- assemble bank file
GET  /api/v1/payment-batches/{id}
GET  /api/v1/payment-batches/{id}/file              -- download file
POST /api/v1/payment-batches/{id}:transmit
POST /api/v1/payment-batches/{id}:acknowledge       -- bank confirmation upload
```

### 4.7  HR admin — rules & reference data

```
GET  /api/v1/rubriques
POST /api/v1/rubriques
PUT  /api/v1/rubriques/{code}                       -- new version (effective date)
GET  /api/v1/rubriques/{code}/versions

GET  /api/v1/formulas
POST /api/v1/formulas                               -- create v1
PUT  /api/v1/formulas/{code}                        -- new version
POST /api/v1/formulas/{code}/tests                  -- add fixture
POST /api/v1/formulas/{code}:run-tests              -- regression
POST /api/v1/formulas/{code}:activate               -- promote version
POST /api/v1/formulas/{code}:rollback

GET  /api/v1/reference/irpp-brackets?asof=2026-02-25
PUT  /api/v1/reference/irpp-brackets                -- new effective version
GET  /api/v1/reference/contribution-rates
PUT  /api/v1/reference/contribution-rates
GET  /api/v1/reference/calendar?from=&to=
```

### 4.8  Reporting / exports

```
GET  /api/v1/reports/dashboard?period=2026-02
GET  /api/v1/reports/masse-salariale?from=&to=&group_by=direction
GET  /api/v1/reports/effectifs?asof=
GET  /api/v1/reports/cumul-das?year=2026&format=csv
GET  /api/v1/reports/legacy/M4SCO_AC_HR_PERIOD?period=  -- thin facade over legacy_compat views
POST /api/v1/exports                                -- async generation, returns job id
GET  /api/v1/exports/{job_id}                       -- status + download URL
```

### 4.9  System

```
GET  /api/v1/health                                 -- liveness
GET  /api/v1/ready                                  -- readiness (DB, queue)
GET  /api/v1/metrics                                -- Prometheus
GET  /api/v1/version
```

### 4.10  gRPC interface (Node.js BFF ↔ C++ engine)

`payroll.proto` (excerpt):

```proto
service PayrollEngine {
  rpc CalculatePeriod (CalcPeriodReq) returns (stream CalcEvent);
  rpc CalculateEmployee (CalcEmpReq) returns (CalcResult);
  rpc PreviewPayslip (PreviewReq) returns (Payslip);     // dry-run, no write
  rpc RecomputePayslip (RecomputeReq) returns (Payslip);
  rpc ReloadFormulas (ReloadReq) returns (ReloadAck);
  rpc ValidateFormula (Formula) returns (ValidationResult);
  rpc HealthCheck (HealthReq) returns (HealthAck);
}

message CalcPeriodReq {
  int64 period_id = 1;
  string triggered_by = 2;
  bool include_terminated = 3;
}

message CalcEvent {
  oneof event {
    StartedEvent  started  = 1;
    ProgressEvent progress = 2;
    EmployeeDone  emp_done = 3;
    ErrorEvent    error    = 4;
    FinishedEvent finished = 5;
  }
}
```

Streaming events let the BFF push real-time progress to the HR UI via
WebSocket.

---

## 5. Backend software architecture (C++)

### 5.1  Big picture

```
┌──────────────────────────────────────────────────────────────┐
│                      Node.js BFF (Next.js)                   │
│  REST/JSON  ◄──── browser ─────►  WebSocket (progress)       │
└──────────┬──────────────────────────────────┬────────────────┘
           │ gRPC                             │ direct SQL (read-only)
           ▼                                  │
┌────────────────────────────┐                │
│   C++ payroll-engine       │                │
│   - gRPC server (HTTP/2)   │                │
│   - thread pool (workers)  │                │
│   - PG connection pool     │◄───────────────┤
│   - rule cache (in-mem AST)│                │
│   - prometheus exporter    │                │
└──────┬─────────────────────┘                │
       │                                      │
       ▼                                      ▼
┌──────────────────────────────────────────────────────────────┐
│                   PostgreSQL 16 (primary + replica)           │
│  schemas: core, hr, time, pay, rules, audit, legacy_compat    │
└──────────────────────────────────────────────────────────────┘
       ▲
       │ ETL during migration only
┌──────────────────────────────────────────────────────────────┐
│           Oracle 23ai (legacy M4PROD72, read-only)           │
└──────────────────────────────────────────────────────────────┘
```

### 5.2  Modules (one library per dotted directory)

```
seeg-engine/
├── api/             gRPC service implementations
├── domain/          value types: Money, Rate, Period, EmployeeId, …
├── repo/            Repository pattern over libpqxx; one file per aggregate
├── rules/           DSL parser, AST, type-checker, evaluator
├── calc/            payroll orchestration (per-employee + per-period)
├── retro/           rappel detection & slice composition
├── output/          payslip assembly, PDF rendering hand-off, GL postings
├── batch/           payment batch file builders (per bank format)
├── concurrency/     thread pool, work-stealing queue, latches, futures
├── observability/   structured logging (spdlog), metrics (prometheus-cpp), tracing (OpenTelemetry C++)
├── config/          YAML/env loader (toml++ or yaml-cpp)
├── util/            small helpers (date, money, rounding, locale)
└── main.cpp         entrypoint
```

### 5.3  Tech stack & libraries

| Concern | Choice |
|---|---|
| Build               | CMake + Ninja, vcpkg/conan for deps |
| Language target     | C++20 (concepts, ranges, jthread, span) |
| gRPC                | grpc + protobuf |
| HTTP (admin/probes) | drogon or cpp-httplib |
| PostgreSQL client   | libpqxx 7+ (connection pool: roll our own around it) |
| Concurrency         | `std::jthread`, `std::stop_token`, `std::latch`, `std::counting_semaphore`, plus a custom MPMC queue (e.g. moodycamel) for the work-stealing pool |
| Async I/O           | Boost.Asio (for gRPC executor / timers) |
| Logging             | spdlog (async sinks, JSON formatter) |
| Metrics             | prometheus-cpp |
| Tracing             | OpenTelemetry C++ SDK (OTLP exporter) |
| Config              | yaml-cpp |
| JSON                | simdjson (read), nlohmann::json (write) |
| Money / decimals    | custom `Money` class on top of `boost::multiprecision::cpp_dec_float<6>` (or `int64` cents) |
| PDF                 | rendered by Node side via Puppeteer/Chromium templates; engine just stores values |
| Testing             | Catch2 + GoogleMock |
| Lint / style        | clang-format, clang-tidy, ASan / TSan / UBSan in CI |

### 5.4  Threading model

A **single process** with three thread pools:

| Pool | Size | Role |
|---|---|---|
| **gRPC IO threads** | `min(8, cores)` | Accept and dispatch RPCs (CompletionQueues). |
| **Worker pool** | `cores × 2` | Per-employee payroll calculations (CPU-bound). |
| **DB pool** (logical) | 64 PG connections, multiplexed | Holds libpqxx connections; workers borrow / return. |

Why per-employee parallelism? Because **employee calculations are
mutually independent** within a period. The orchestrator partitions an
employee list, hands chunks to workers, each worker:

```cpp
// pseudo-code
void calculate_period(PeriodId pid) {
    auto employees = repo::list_active_employees(pid);
    rules::EngineCache cache = rules::load_active(pid.pay_date);

    std::counting_semaphore<> sem(WORKERS);
    std::vector<std::jthread> threads;

    for (auto chunk : chunk_into(employees, WORKERS * 8)) {
        sem.acquire();
        threads.emplace_back([=, &sem, &cache] {
            auto txn = db::pool().borrow();
            for (auto emp : chunk) {
                try {
                    auto ctx = build_context(txn, emp, pid);
                    auto slip = compute_payslip(ctx, cache);
                    persist_payslip(txn, slip);
                    publish_event(EmployeeDone{emp, slip.bulletin_no});
                } catch (const std::exception& ex) {
                    publish_event(ErrorEvent{emp, ex.what()});
                }
            }
            sem.release();
        });
    }
    for (auto& t : threads) t.join();
    finalize_run(pid);
}
```

### 5.5  Calculation kernel (per employee)

```cpp
Payslip compute_payslip(const CalcContext& ctx, const rules::EngineCache& cache) {
    // 1. resolve all bases & rates (formulas declare their inputs)
    auto resolver = rules::Resolver{ctx, cache};

    // 2. iterate rubriques in dependency order (topological from cache)
    Payslip out{ctx.employee_id, ctx.period_id};
    for (const auto& r : cache.rubriques_in_order()) {
        auto value = resolver.evaluate(r.formula_code);   // returns Money/Rate/...
        if (!value || (*value == 0 && !r.print_zero)) continue;
        out.lines.emplace_back(make_line(r, *value, resolver.last_inputs()));
    }

    // 3. retro slices (rappels)
    for (const auto& retro : retro::detect(ctx)) {
        auto retro_lines = compute_retro_lines(retro, cache);
        out.lines.insert(out.lines.end(), retro_lines.begin(), retro_lines.end());
    }

    // 4. totals (single pass over lines)
    out.compute_totals();

    return out;
}
```

### 5.6  Concurrency rules (must be enforced by code review and `clang-tidy`)

- All shared state is either `const` after construction (the rule cache) or
  protected by `std::shared_mutex`.
- DB connections are **owned** by a single thread for the duration of a
  payslip; never shared.
- No global mutable variables. Configuration is passed by reference.
- All loggers and metrics are thread-safe by design.
- Cancellation: every long-running RPC takes a `std::stop_token` and
  cooperatively checks it between employees.

### 5.7  Persistence rules

- One DB transaction per **payslip** (not per period). Failures of one
  payslip don't roll back others.
- All writes are idempotent on `(period_id, employee_id)` — re-runs
  `INSERT ... ON CONFLICT (period_id, employee_id) DO UPDATE`.
- `pay.payslip_line` is rewritten in full on each calculation (delete + bulk
  insert) — simpler and safer than diffing.
- All amounts go through a single `Money` type (no `double` ever in
  business code).

### 5.8  Operational concerns

| Concern | Approach |
|---|---|
| Deployment | Single static binary in a slim container. Run 2-3 replicas behind gRPC LB; calculation work is sticky per period. |
| Hot reload | `SIGHUP` reloads formulas + rates from DB; in-flight calcs continue with snapshot. |
| Config | YAML file + env vars; secrets via Vault sidecar. |
| Backups | PG continuous archiving (WAL-E / pgBackRest); daily logical dumps of `pay.*`. |
| Monitoring | Prom / Grafana dashboards: queue depth, calc duration p50/p95, errors, DB connection saturation. |
| Tracing | OTLP → Tempo/Jaeger. Spans per RPC, per employee. |
| Audit | Every mutation goes via stored procedures that capture `recorded_by`. |
| Security | mTLS between Node and C++; PostgreSQL with TLS; role-per-microservice with least privilege. |

---

## 6. Frontend architecture (Node.js)

### 6.1  Stack

- **Framework:** Next.js 15 (App Router, React Server Components)
- **Language:** TypeScript 5
- **State:** TanStack Query for server state, Zustand for local UI state
- **UI:** Tailwind + shadcn/ui (built on Radix), recharts for dashboards
- **i18n:** next-intl (FR primary, EN fallback)
- **Auth:** NextAuth + OIDC (Keycloak in front)
- **PDF:** Puppeteer (or react-pdf) with template under `apps/web/pdf-templates/payslip.tsx`
- **WebSocket:** for live calculation progress
- **Tests:** Vitest + Playwright

### 6.2  Modules

```
apps/web/
├── app/
│   ├── (employee)/         self-service
│   ├── (manager)/          team views
│   ├── (hr)/               payroll operations
│   ├── (admin)/            rubriques, formulas, reference data
│   ├── (exec)/             dashboards
│   └── (auth)/
├── components/
├── lib/
│   ├── api/                generated SDK from OpenAPI
│   ├── grpc/               (none — BFF talks gRPC; web only sees REST)
│   └── auth/
└── pdf-templates/
```

The Next.js app **never talks gRPC directly** — all engine calls go
through the BFF (a small set of Next.js Route Handlers) that proxy
gRPC ↔ HTTP/JSON.

---

## 7. Data integrity & "won't break old reports"

| Old report | Old query target | New backing |
|---|---|---|
| Bulletin de paie     | `M4SFR_AC_HR_PERIOD` (cnx2603 layout) | `pay.payslip` + `pay.payslip_line` (1-for-1 columns via legacy view) |
| Masse salariale      | aggregate over `M4SFR_AC_HR_PERIOD`    | `reporting.mv_masse_salariale` (refreshed nightly) |
| Cumul DAS annuel     | aggregate over yearly slices            | `pay.cumul_das` (incrementally maintained) |
| Ordre de paiement    | `M4SCO_PAYMEN_ORDER` + `M4SCO_PAYMENT`  | `pay.payment_batch` + `pay.payment` |
| Comptabilisation GL  | `M4SCO_GL_*`                            | `pay.gl_posting` |
| Effectifs            | counts on `STD_HR` joined to `STD_PERSON` | `reporting.mv_headcount` |
| États fiscaux Gabon  | per-rubrique sums                       | view in `legacy_compat` matching old query shapes |

The **`legacy_compat` schema** is the contract: any report that today
reads `M4SFR_AC_HR_PERIOD` continues to work unchanged for at least 24
months after cut-over.

---

## 8. What we explicitly chose to do vs the old system

| Old behavior | New behavior | Reason |
|---|---|---|
| 679-column wide table for bulletins | `payslip` + `payslip_line` (row per rubrique) | Standard normalization; queryable; smaller per-row footprint |
| `SCO_TOT_EARNINGS=0` while `SCO_NET` populated | Totals computed from lines, denormalized for read speed | No more "always-zero" magic |
| `M4SFR_HR_PER_B_PAY` empty / `M4SCO_PAYS` 1 row | Removed; replaced by `payslip_line` | Eliminates phantom tables |
| Rappels in extra rows on same `SCO_DT_PAY` | Rappels = `payslip_line` rows with `slice_kind='retro'` and `original_period_id` | Explicit, queryable, reversible |
| 8-way denormalization in `M4SCO_HR_ROLE` | Split into `hr.assignment` + FK refs | Clean integrity |
| LN4 stored as Polish-notation CLOB | DSL source + AST in `rules.formula`, versioned | Diffable, testable, Git-trackable |
| 7-language denormalized name columns | Translation table or column-per-locale only where used | YAGNI |
| Soft FKs only documented in `M4RDC_RELATIONS` | Real FOREIGN KEY constraints | DB enforces integrity |
| Aux-dump tables (`_OLD`, `_AVAP202409`, `RAUD_*`, `TEMP_*`) | Excluded; only normalized tables | Smaller surface |
| WE8MSWIN1252 charset | UTF-8 throughout | Modern |
| No bitemporality | `tstzrange` + system-versioned audit | Auditable, rewindable |

---

## 9. Out-of-scope (for this design)

- DSN/URSSAF-equivalent regulatory exports — we will define them once
  SEEG provides the spec for Gabonese filings.
- Workflow engine (M4RWF_*) — replaced by a small task model attached to
  payslip / leave / onboarding processes; details in a separate doc.
- Recruitment / training / competency (M4SCO_KN_*, M4SCO_DEV_*) — out of
  the migration's first wave; they can be added later by mounting their
  own schemas next to `hr`.

---

## 10. Acceptance criteria

The migration is considered complete when:

1. The 6 reproduced bulletins of February 2026 (cnx2603.pdf) are
   re-rendered from the new database — to the franc — by the C++ engine,
   end-to-end (`POST /api/v1/periods/{id}/calculations` + `GET
   /api/v1/me/payslips/{id}/pdf`).
2. The full February 2026 period is reconciled to the franc against the
   legacy `M4SFR_AC_HR_PERIOD` for **all 8 146 employees**.
3. Three consecutive months of parallel run produce identical totals
   between old and new for masse salariale, cumul DAS, payment batches.
4. All open user-stories rated MVP are demoed and accepted by SEEG.
5. The `legacy_compat` views satisfy 100% of the existing report SQL
   inventory (audit performed before cut-over).

---

## 11. Open follow-ups (track in project board)

- [ ] Confirm Gabonese regulatory export formats (DSN-equivalent).
- [ ] Decide on bank file format (Gabon) — talk to BICIG / UGB / BGFI.
- [ ] Decide on PDF template layout 1-for-1 with current SEEG bulletin.
- [ ] Define onboarding workflow steps with SEEG HR.
- [ ] Decide on SSO provider (Keycloak vs. Entra ID).
- [ ] Define DR / RPO / RTO targets and capacity sizing (peak: 8 146
      employees × 4 retro slices × 12 months ≈ 391k payslip writes/year).
- [ ] Inventory the existing report SQL set (the closure of `legacy_compat`).
