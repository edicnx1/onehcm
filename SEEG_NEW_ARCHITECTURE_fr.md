# SEEG Paie & RH — Conception de la nouvelle architecture

**Compilé :** Mai 2026
**Accompagne :** [SEEG_DB_REPORT_fr.md](SEEG_DB_REPORT_fr.md)
**Portée :** Architecture cible pour la migration de META4-PeopleNet
(Oracle, schéma `M4PROD72`) vers une pile moderne :

- **Base de données :** PostgreSQL 16+
- **Interface :** Node.js (Next.js / React)
- **Backend :** Application C++ multi-threadée
- **Contrainte de migration :** les rapports existants (paie, comptabilisations GL, états
  réglementaires) doivent rester valides.

---

## 0. Principes directeurs

| # | Principe |
|---|---|
| 1 | **Source unique de vérité.** Chaque valeur de paie est stockée une seule fois ; les agrégats sont des vues/vues matérialisées, non stockés. |
| 2 | **Bitemporalité pour tout ce qui compte.** Temps effectif (quand le fait s'applique) + temps de transaction (quand il a été enregistré). Utiliser `tstzrange` + triggers de `system_versioning`. |
| 3 | **Bulletin normalisé.** Remplacer le tableau `M4SFR_AC_HR_PERIOD` à 679 colonnes par un en-tête `payslip` + une ligne `payslip_line` par rubrique. |
| 4 | **Rappels au rang égal.** Modélisés comme des lignes de bulletin supplémentaires liées à la période originale. |
| 5 | **Moteur de règles externe.** Formules dans un DSL dédié, exécutées par le moteur C++, versionnées dans Git, rechargement à chaud. |
| 6 | **Données de référence en premier.** 26 cat-conv, 267 échelons, barème IRPP, calendrier — figés lors du basculement et vérifiés. |
| 7 | **Les 6 bulletins reproduits sont la base de régression.** Chaque changement de formule les re-génère au franc. |
| 8 | **Couche de compatibilité rétroactive.** Un schéma `legacy_compat` en lecture seule expose des vues nommées comme les anciennes tables `M4*` pour les rapports/exports existants. |
| 9 | **Prêt pour le multi-locataire.** `org_id` sur chaque ligne opérationnelle + politiques Row-Level Security. |
|10 | **Pas de magie.** Pas de CLOBs de bytecode ; pas de 7 colonnes dénormalisées de langues ; pas de clés étrangères souples. |

---

## 1. Base de données — schéma PostgreSQL

### 1.1  Disposition du schéma

```
seeg_db
├── core            -- données de référence (qui changent lentement, vérifiées)
├── hr              -- personnes, employés, contrats, structure org
├── time            -- calendrier, présence, absences, heures supplémentaires, congés
├── pay             -- rubriques, périodes, bulletins, paiements, GL
├── rules           -- définitions du DSL des formules (versionnées)
├── audit           -- tables d'ombre versionnées par le système (gérées automatiquement)
├── legacy_compat   -- vues en lecture seule correspondant aux anciens noms M4*
└── reporting       -- vues matérialisées pour les tableaux de bord / exports
```

Conventions pour chaque table opérationnelle :
- `id BIGSERIAL PRIMARY KEY`
- `org_id SMALLINT NOT NULL DEFAULT 1` (tenant)
- `effective_period TSTZRANGE NOT NULL DEFAULT tstzrange(now(), null)`
- `recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- `recorded_by TEXT NOT NULL`
- suppression logicielle = limite supérieure sur `effective_period`
- les triggers répliquent chaque changement dans `audit.<table>` (versioning du système)
- la contrainte d'exclusion garantit pas de chevauchement de `effective_period` pour la
  même clé métier

### 1.2  Données de référence (`core`)

Petit, lent, gouverné ; chargé en premier, figé lors du basculement.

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

CREATE TABLE core.work_unit (              -- ex STD_WORK_UNIT (hiérarchique)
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

CREATE TABLE core.csp (                              -- Collège: E/M/C et CSP
    code            CHAR(2) PRIMARY KEY,             -- 'E','M','C','MS','CSUP'…
    college         CHAR(1) NOT NULL,                -- 'E','M','C'
    label_fr        TEXT NOT NULL
);

CREATE TABLE core.salary_grid (                      -- remplace M4CGA_H_ECHELON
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
    bracket_index   SMALLINT NOT NULL,               -- 0..7 (barème actif)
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

### 1.3  Personnes et emploi (`hr`)

Clé unique d'employé (`employee_id`) — confirmée dans la source comme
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
    -- détails de contact correctement séparés
    email           TEXT,
    phone           TEXT,
    address_line1   TEXT,
    address_line2   TEXT,
    city            TEXT,
    province        TEXT,
    country_code    CHAR(2)
);

CREATE TABLE hr.employee (                           -- une ligne par employé
    id              BIGINT PRIMARY KEY REFERENCES hr.person,
    org_id          SMALLINT NOT NULL,
    legal_entity_id SMALLINT NOT NULL REFERENCES core.legal_entity,
    matricule       TEXT UNIQUE NOT NULL,            -- "matricule" visible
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

-- Attribution à date d'effet : dénormalisation 8 voies divisée en relations appropriées
CREATE TABLE hr.assignment (                         -- ex M4SCO_HR_ROLE (divisé)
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
    base_salary     NUMERIC(14,2) NOT NULL,          -- instantané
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

### 1.4  Temps et absences (`time`)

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

### 1.5  Modèle de paie (`pay`) — le cœur de la migration

```sql
-- Catalogue des rubriques (remplace M4RCH_PAYROLL_ITEM + M4RCH_PI_TEMPLATES)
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

-- Registre de périodes (remplace M4SCO_HT_PAYS) — petit, vérifié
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

-- Entrées variables ("éléments variables") pour une période.
-- Vide pour SEEG actuellement, mais conservé pour les futurs contournements.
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

-- Bulletin (en-tête) — un par (employé, période). Rappels = lignes supplémentaires.
CREATE TABLE pay.payslip (
    id              BIGSERIAL PRIMARY KEY,
    org_id          SMALLINT NOT NULL,
    period_id       BIGINT NOT NULL REFERENCES pay.period,
    employee_id     BIGINT NOT NULL REFERENCES hr.employee,
    bulletin_no     TEXT UNIQUE NOT NULL,            -- '1018849'
    -- Instantané d'identification (figé au moment du calcul)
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
    -- Totaux (dénormalisés pour la rapidité ; recomposables à partir des lignes)
    total_brut          NUMERIC(14,2) NOT NULL,
    total_cot_sal       NUMERIC(14,2) NOT NULL,
    total_irpp          NUMERIC(14,2) NOT NULL,
    total_nimp          NUMERIC(14,2) NOT NULL,
    total_retenues      NUMERIC(14,2) NOT NULL,
    net_imposable       NUMERIC(14,2) NOT NULL,
    net_a_payer         NUMERIC(14,2) NOT NULL,
    total_cot_patr      NUMERIC(14,2) NOT NULL,
    -- Cycle de vie
    status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','validated','paid','cancelled')),
    calculated_at   TIMESTAMPTZ NOT NULL,
    calculated_by   TEXT NOT NULL,
    validated_at    TIMESTAMPTZ,
    validated_by    TEXT,
    paid_at         TIMESTAMPTZ,
    pdf_blob_id     UUID,                            -- pointeur vers S3/MinIO
    UNIQUE (period_id, employee_id)
);

-- Une ligne par rubrique par tranche. Les rappels sont des lignes supplémentaires liées à la période originale.
CREATE TABLE pay.payslip_line (
    id              BIGSERIAL PRIMARY KEY,
    payslip_id      BIGINT NOT NULL REFERENCES pay.payslip ON DELETE CASCADE,
    rubrique_code   TEXT NOT NULL REFERENCES pay.rubrique,
    -- Le trio d'montants
    base            NUMERIC(14,4),
    rate            NUMERIC(10,6),
    quantity        NUMERIC(10,4),
    amount          NUMERIC(14,2) NOT NULL DEFAULT 0,
    sign            SMALLINT NOT NULL DEFAULT 1 CHECK (sign IN (-1, 1)),
    -- Info de tranche : NULL = mois courant, sinon période originale ajustée
    slice_kind      TEXT NOT NULL DEFAULT 'current'
                    CHECK (slice_kind IN ('current','retro')),
    original_period_id BIGINT REFERENCES pay.period,  -- pour les rappels
    -- Affichage
    display_order   INTEGER NOT NULL,
    section         TEXT NOT NULL CHECK (section IN
                      ('GAIN_IMP','GAIN_NIMP','COT_SAL','IRPP','RET','COT_PATR','RECAP'))
);

CREATE INDEX ON pay.payslip_line (payslip_id);
CREATE INDEX ON pay.payslip_line (rubrique_code);

-- Cumuls annuels DAS (déclaratif annuel)
CREATE TABLE pay.cumul_das (
    id              BIGSERIAL PRIMARY KEY,
    employee_id     BIGINT NOT NULL,
    fiscal_year     SMALLINT NOT NULL,
    rubrique_code   TEXT NOT NULL REFERENCES pay.rubrique,
    cumulative_amount NUMERIC(14,2) NOT NULL,
    last_period_id  BIGINT REFERENCES pay.period,
    UNIQUE (employee_id, fiscal_year, rubrique_code)
);

-- Débours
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

-- Comptabilisations GL (remplace M4SCO_GL_*)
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

### 1.6  Moteur de règles (`rules`)

```sql
CREATE TABLE rules.formula (
    code            TEXT PRIMARY KEY,                 -- 'CNSS_EMP_AMOUNT','IRPP_TOTAL'
    description     TEXT,
    inputs          JSONB NOT NULL,                   -- entrées déclarées ["base","rate"]
    output_kind     TEXT NOT NULL CHECK (output_kind IN ('amount','rate','base','quantity','flag')),
    -- Source DSL (un petit langage d'expression typé ; voir §1.7)
    dsl_source      TEXT NOT NULL,
    compiled_ast    JSONB,                            -- AST analysé ; mis en cache pour l'exécution
    -- Versioning
    version         INTEGER NOT NULL DEFAULT 1,
    effective_period TSTZRANGE NOT NULL,
    git_ref         TEXT,                             -- SHA du commit où il a été créé
    UNIQUE (code, version, effective_period)
);

CREATE TABLE rules.formula_test (                    -- fixtures de régression
    id              BIGSERIAL PRIMARY KEY,
    formula_code    TEXT NOT NULL REFERENCES rules.formula(code),
    name            TEXT NOT NULL,
    inputs_json     JSONB NOT NULL,
    expected_output NUMERIC(14,4) NOT NULL,
    last_run_at     TIMESTAMPTZ,
    last_run_passed BOOLEAN
);

CREATE TABLE rules.calculation_run (                 -- piste d'audit
    id              BIGSERIAL PRIMARY KEY,
    period_id       BIGINT NOT NULL REFERENCES pay.period,
    started_at      TIMESTAMPTZ NOT NULL,
    finished_at     TIMESTAMPTZ,
    employees_count INTEGER,
    success_count   INTEGER,
    error_count     INTEGER,
    formula_versions JSONB NOT NULL,                  -- instantané de tous (code,version)
    triggered_by    TEXT NOT NULL,
    log_blob_id     UUID
);
```

### 1.7  DSL des formules (un petit langage d'expression typé)

Le DSL est **délibérément pas Turing-complet** pour les formules individuelles —
le moteur contrôle l'ordre des dépendances, les plafonds et l'arrondi. Seulement ce qui est
nécessaire pour exprimer les rubriques de SEEG.

Grammaire (EBNF, simplifiée) :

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

Fonctions intégrées (intentionnellement limitées) :
`min`, `max`, `cap(x, c)` (= `min(x, c)`), `round(x, n)`, `floor`, `ceil`,
`abs`, `coalesce`, `lookup_bracket(table, value)`,
`year_to_date(emp, rubrique)`, `pct(x, p)` (= `x * p / 100`).

**Exemples** (portage des règles LN4 du §5.2 du rapport antérieur) :

```dsl
-- CNSS salariale
formula CNSS_EMP_AMOUNT:
  inputs base, rate
  output_kind amount
  source: round(base * rate, 0)

-- CNAMGS salariale (gardée par type de contrat)
formula CNAMGS_EMP_AMOUNT:
  inputs base, rate, contract_type
  output_kind amount
  source: if contract_type = "CDI" or contract_type = "CDD"
          then round(base * rate, 0)
          else 0

-- IRPP / ISR (multi-tranche)
formula IRPP_AMOUNT:
  inputs gross_taxable, fiscal_parts, brackets
  output_kind amount
  source:
    let base_part = (gross_taxable * 0.80) / fiscal_parts in
    let bracket   = lookup_bracket(brackets, base_part) in
    round((base_part * bracket.rate_pct/100 - bracket.minorant) * fiscal_parts, 0)
```

Le moteur C++ compile chaque formule en un petit AST (`compiled_ast` JSONB)
et l'évalue dans un contexte par employé. La recompilation se fait à la mise à jour
de la formule ; l'AST est rechargé à chaud en envoyant `SIGHUP` au moteur
ou via API.

### 1.8  Audit / versioning du système (`audit`)

Pour chaque table opérationnelle, nous conservons une ombre avec les colonnes `valid_from` /
`valid_until`, alimentée par des triggers. Implémentée soit via l'extension
[`temporal_tables`](https://github.com/arkhipov/temporal_tables)
soit avec des triggers manuels — choix différé à l'implémentation.

### 1.9  Compatibilité rétroactive (`legacy_compat`)

Des **vues** en lecture seule nommées comme les anciennes tables `M4*`, mappant les
données normalisées vers l'ancienne forme. Cela garantit que les rapports existants
continuent à fonctionner pendant qu'ils sont progressivement migrés.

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
      0                               AS sco_tot_earnings,        -- toujours 0 dans la source
      0                               AS sco_tot_deductions,
      ps.total_brut                   AS sfr_tot_gross_mont
  FROM pay.payslip ps
  JOIN pay.period pe ON pe.id = ps.period_id
  JOIN hr.employee e ON e.id = ps.employee_id
  JOIN core.organization p ON p.id = ps.org_id;

CREATE VIEW legacy_compat.M4SFR_AC_HR_PERIOD AS
  SELECT … (dépivotage de payslip_line : colonne par CGA_BAS_/CGA_RTE_/CGA_MNT_*) …
```

Le dépivotage est généré automatiquement à partir du tableau `pay.rubrique.legacy_codes` :
un script `tools/build_legacy_view.py` régénère la définition de la vue
à chaque changement de rubrique.

---

## 2. Stratégie de migration

### 2.1  Ordre des opérations

```
Phase 1 — Bootstrap du schéma       (créer nouveaux schémas, formules, fixtures)
Phase 2 — ETL de données de référence (organisation, emplois, work_unit, csp,
                                    salary_grid, IRPP, contribution_rate)
Phase 3 — Personnes et employés     (hr.person, hr.employee, hr.assignment)
Phase 4 — Historique de temps (léger) (seulement aussi loin que légalement requis, ~3a)
Phase 5 — Remplissage rétroactif    (dépivotage de M4SFR_AC_HR_PERIOD en
                                    payslip + payslip_line, validation
                                    des totaux ligne par ligne)
Phase 6 — Exécution parallèle       (calcul de mar/avr/mai 2026 en parallèle
                                    sur les deux systèmes ; réconciliation au franc)
Phase 7 — Basculement               (gel de l'ancienne BD en lecture seule ; basculement
                                    de la transmission des paiements vers nouveau système)
Phase 8 — Déclassement             (vues legacy_compat conservées 24 mois
                                    pour satisfaire les anciens rapports)
```

### 2.2  Règles de réconciliation (doivent être VERTES avant basculement)

Pour chaque tuple (employé, période) dans la portée de migration :

```
ASSERT new.payslip.net_a_payer = old.M4SCO_AC_HR_PERIOD.SCO_NET
ASSERT new.payslip.total_brut  = old.M4SFR_AC_HR_PERIOD.CGA_TOT_BRUT
ASSERT pour chaque rubrique r :
        SUM(new.payslip_line WHERE rubrique_code=r) =
        old.M4SFR_AC_HR_PERIOD."CGA_MNT_<r>" (per legacy_codes mapping)
```

Les 6 bulletins cnx2603 sont l'ensemble de test de départ — la suite de migration
s'étend à la portée complète.

---

## 3. Histoires utilisateur (interface)

### 3.1  Persona : Employé (libre-service)

| ID | En tant que… | Je veux… | Afin que… |
|---|---|---|---|
| E-01 | employé | consulter mes bulletins actuels et passés | je puisse vérifier mon salaire |
| E-02 | employé | télécharger mon bulletin en PDF | je puisse le soumettre à une banque ou propriétaire |
| E-03 | employé | voir les totaux de l'année jusqu'à maintenant | je puisse planifier impôts et épargne |
| E-04 | employé | demander un congé (CP, MAL, MAT) | je puisse être absent légalement |
| E-05 | employé | voir mon solde de congés | je sache combien de jours il me reste |
| E-06 | employé | mettre à jour mon compte bancaire | mon prochain salaire aille au bon endroit |
| E-07 | employé | mettre à jour mon adresse / téléphone / famille | HR ait les bonnes infos |
| E-08 | employé | consulter mon contrat et infos de poste (lecture seule) | je sache mon rôle / échelon |
| E-09 | employé | recevoir des notifications (bulletin disponible, décision congé) | je sois informé rapidement |
| E-10 | employé | me connecter via SSO / 2FA | mes données soient sécurisées |

### 3.2  Persona : Manager (encadrant)

| ID | En tant que… | Je veux… | Afin que… |
|---|---|---|---|
| M-01 | manager | approuver / rejeter demandes de congés de mon équipe | les absences soient contrôlées |
| M-02 | manager | voir effectifs et coûts par ma unité | je planifie mon budget |
| M-03 | manager | voir calendrier des absences de mon équipe | je planifie la charge de travail |
| M-04 | manager | soumettre des déclarations d'heures supplémentaires | l'équipe soit payée correctement |

### 3.3  Persona : Gestionnaire de paie (RH)

| ID | En tant que… | Je veux… | Afin que… |
|---|---|---|---|
| HR-01 | RH | ouvrir / clôturer une période de paie | le moteur sache quand s'exécuter |
| HR-02 | RH | entrer des éléments variables (primes, retenues) | les cas exceptionnels soient traités |
| HR-03 | RH | déclencher une exécution de calcul de paie | les bulletins soient produits |
| HR-04 | RH | voir les logs de calcul et erreurs | je puisse corriger les problèmes |
| HR-05 | RH | valider (ou rejeter) les bulletins calculés | seuls les bulletins corrects soient payés |
| HR-06 | RH | déclencher un rappel pour une période antérieure | les ajustements rétroactifs soient traités |
| HR-07 | RH | intégrer un nouvel employé (matricule, contrat, rôle, banque) | les nouvelles embauches soient payées à temps |
| HR-08 | RH | terminer un employé (calculs de fin de contrat) | la paie de départ soit correcte |
| HR-09 | RH | attribuer massivement des augmentations collectives | l'indexation annuelle soit appliquée |
| HR-10 | RH | exporter les fichiers de paiement (fichier banque) | les salaires soient versés |
| HR-11 | RH | exporter rapports DAS / cumuls pour autorités fiscales | conformité réglementaire |
| HR-12 | RH | rechercher employés par n'importe quel champ | je puisse localiser rapidement les dossiers |

### 3.4  Persona : Paramétreur de paie (admin RH)

| ID | En tant que… | Je veux… | Afin que… |
|---|---|---|---|
| HRA-01 | paramétreur | créer / verser une rubrique | les nouveaux éléments de paie soient déployables |
| HRA-02 | paramétreur | éditer une formule dans le DSL | les règles évoluent avec la réglementation |
| HRA-03 | paramétreur | exécuter des tests unitaires de formule avant activation | aucune formule ne devienne active non testée |
| HRA-04 | paramétreur | mettre à jour barème IRPP / taux de cotisations | les changements impôts / sociaux soient appliqués |
| HRA-05 | paramétreur | promouvoir version de formule avec date d'effet | les changements s'appliquent au bon moment |
| HRA-06 | paramétreur | annuler version de formule | les erreurs puissent être inversées |
| HRA-07 | paramétreur | planifier travaux en batch périodiques (cumul DAS, exports) | les opérations soient automatisées |

### 3.5  Persona : Cadre dirigeant (direction)

| ID | En tant que… | Je veux… | Afin que… |
|---|---|---|---|
| EX-01 | direction | voir coût total mensuel paie (brut + patron) par direction | je suive les dépenses |
| EX-02 | direction | comparer évolution d'une période à l'autre | j'identifie les tendances |
| EX-03 | direction | creuser par collège / cat. conv. / direction / service | je comprenne les drivers de coûts |
| EX-04 | direction | exporter un tableau de bord PDF exécutif | je partage avec le conseil |
| EX-05 | direction | voir évolution effectifs + turnover | j'évalue la santé RH |
| EX-06 | direction | voir alertes anomalies (pic heures supp, nb erreurs) | j'agisse sur les problèmes rapidement |

### 3.6  Persona : Auditeur (lecture seule)

| ID | En tant que… | Je veux… | Afin que… |
|---|---|---|---|
| AU-01 | auditeur | voir qui a validé chaque bulletin et quand | je vérifie la séparation des tâches |
| AU-02 | auditeur | voir la version de formule utilisée pour tout bulletin antérieur | je puisse reproduire les calculs |
| AU-03 | auditeur | exporter un exemple de période en format figé | j'exécute les contrôles externes |
| AU-04 | auditeur | voir tous les changements aux données de référence dans le temps | je fais confiance aux données |

### 3.7  Persona : Système (opérateur)

| ID | En tant que… | Je veux… | Afin que… |
|---|---|---|---|
| SY-01 | opérateur | surveiller la santé du pool de workers backend | je maintienne le moteur actif |
| SY-02 | opérateur | voir profondeur de queue des calculs en cours | j'ajuste les workers de manière appropriée |
| SY-03 | opérateur | redémarrer un worker coincé | la récupération soit rapide |
| SY-04 | opérateur | gérer rôles SSO / RBAC | l'accès reste correct |

---

## 4. Conception d'API

HTTP/JSON de style REST pour lectures synchrones et petites écritures ; événements **NATS / Kafka**
pour travail asynchrone ; **gRPC** pour le chemin critique entre le BFF Node.js et
le backend C++.

### 4.1  Conventions

- URL de base : `/api/v1`
- Auth : JWT Bearer (OIDC). Rôles : `employee`, `manager`, `hr`, `hr_admin`,
  `exec`, `auditor`, `system`.
- Tous les champs montant : entier `amount_xaf` ou chaîne décimale avec 2 décimales.
- Dates : ISO-8601 (`2026-02-25`).
- Pagination : `?page=1&page_size=50` ; réponses englobent données + `{total, page}`.
- Erreurs : RFC 7807 problem-json.
- Idempotence : en-tête `Idempotency-Key` sur tous les endpoints mutants.
- Limitation de débit : 100 req/s par utilisateur ; 1000 req/s par rôle `system`.

### 4.2  Auth

```
POST /api/v1/auth/login                  -- retourne JWT (ou redirige vers OIDC)
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
GET  /api/v1/auth/me                     -- utilisateur courant + rôles
```

### 4.3  Libre-service employé

```
GET  /api/v1/me/payslips                            -- liste (paginable)
GET  /api/v1/me/payslips/{id}                       -- en-tête + lignes
GET  /api/v1/me/payslips/{id}/pdf                   -- octets
GET  /api/v1/me/cumul-das?year=2026                 -- totaux année jusqu'à maintenant
GET  /api/v1/me/leave-balance
POST /api/v1/me/leave-requests                      -- nouvelle demande
GET  /api/v1/me/leave-requests
PUT  /api/v1/me/profile                             -- adresse, téléphone (champs approuvés RH via workflow)
PUT  /api/v1/me/bank-account
```

### 4.4  RH — employés

```
GET  /api/v1/employees?q=&unit=&status=             -- recherche
POST /api/v1/employees                              -- intégration
GET  /api/v1/employees/{id}
PUT  /api/v1/employees/{id}
POST /api/v1/employees/{id}/assignments             -- nouvelle tranche attribution
PUT  /api/v1/employees/{id}/assignments/{aid}
DELETE /api/v1/employees/{id}/assignments/{aid}     -- soft-delete (ferme effective_period)
POST /api/v1/employees/{id}/terminate               -- déclenche calcul fin de contrat
GET  /api/v1/employees/{id}/payslips
GET  /api/v1/employees/{id}/audit                   -- historique système-versionné
```

### 4.5  RH — périodes et paie

```
GET  /api/v1/periods?status=open
POST /api/v1/periods                                -- déclarer nouvelle période
PUT  /api/v1/periods/{id}                           -- mettre à jour dates
POST /api/v1/periods/{id}/close
POST /api/v1/periods/{id}/reopen

POST /api/v1/periods/{id}/inputs                    -- entrées variables en masse
GET  /api/v1/periods/{id}/inputs

POST /api/v1/periods/{id}/calculations              -- mettre en queue calcul complet
POST /api/v1/periods/{id}/calculations:single       -- employé unique
GET  /api/v1/calculations/{run_id}                  -- progression et statut
GET  /api/v1/calculations/{run_id}/errors           -- stream d'erreurs

GET  /api/v1/periods/{id}/payslips                  -- liste
POST /api/v1/payslips/{id}:validate
POST /api/v1/payslips/{id}:reject                   -- retour à brouillon
POST /api/v1/payslips/{id}:cancel                   -- seulement si non payé

POST /api/v1/periods/{id}/rappels                   -- créer ajustements rétroactifs
```

### 4.6  RH — paiements

```
POST /api/v1/periods/{id}/payment-batches           -- assembler fichier banque
GET  /api/v1/payment-batches/{id}
GET  /api/v1/payment-batches/{id}/file              -- télécharger fichier
POST /api/v1/payment-batches/{id}:transmit
POST /api/v1/payment-batches/{id}:acknowledge       -- upload confirmation banque
```

### 4.7  Admin RH — règles et données de référence

```
GET  /api/v1/rubriques
POST /api/v1/rubriques
PUT  /api/v1/rubriques/{code}                       -- nouvelle version (date d'effet)
GET  /api/v1/rubriques/{code}/versions

GET  /api/v1/formulas
POST /api/v1/formulas                               -- créer v1
PUT  /api/v1/formulas/{code}                        -- nouvelle version
POST /api/v1/formulas/{code}/tests                  -- ajouter fixture
POST /api/v1/formulas/{code}:run-tests              -- régression
POST /api/v1/formulas/{code}:activate               -- promouvoir version
POST /api/v1/formulas/{code}:rollback

GET  /api/v1/reference/irpp-brackets?asof=2026-02-25
PUT  /api/v1/reference/irpp-brackets                -- nouvelle version d'effet
GET  /api/v1/reference/contribution-rates
PUT  /api/v1/reference/contribution-rates
GET  /api/v1/reference/calendar?from=&to=
```

### 4.8  Rapports / exports

```
GET  /api/v1/reports/dashboard?period=2026-02
GET  /api/v1/reports/masse-salariale?from=&to=&group_by=direction
GET  /api/v1/reports/effectifs?asof=
GET  /api/v1/reports/cumul-das?year=2026&format=csv
GET  /api/v1/reports/legacy/M4SCO_AC_HR_PERIOD?period=  -- façade mince sur vues legacy_compat
POST /api/v1/exports                                -- génération asynchrone, retourne id tâche
GET  /api/v1/exports/{job_id}                       -- statut + URL téléchargement
```

### 4.9  Système

```
GET  /api/v1/health                                 -- liveness
GET  /api/v1/ready                                  -- readiness (BD, queue)
GET  /api/v1/metrics                                -- Prometheus
GET  /api/v1/version
```

### 4.10  Interface gRPC (BFF Node.js ↔ moteur C++)

`payroll.proto` (extrait) :

```proto
service PayrollEngine {
  rpc CalculatePeriod (CalcPeriodReq) returns (stream CalcEvent);
  rpc CalculateEmployee (CalcEmpReq) returns (CalcResult);
  rpc PreviewPayslip (PreviewReq) returns (Payslip);     // essai, pas d'écriture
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

Les événements en stream permettent au BFF de pousser la progression en temps réel
vers l'interface RH via WebSocket.

---

## 5. Architecture backend (C++)

### 5.1  Vue d'ensemble

```
┌──────────────────────────────────────────────────────────────┐
│                      BFF Node.js (Next.js)                   │
│  REST/JSON  ◄──── navigateur ─────►  WebSocket (progression) │
└──────────┬──────────────────────────────────┬────────────────┘
           │ gRPC                             │ SQL direct (lecture seule)
           ▼                                  │
┌────────────────────────────┐                │
│   moteur-paie C++          │                │
│   - serveur gRPC (HTTP/2)  │                │
│   - pool de threads (workers) │            │
│   - pool connexions PG     │◄───────────────┤
│   - cache règles (AST mém) │                │
│   - exporter prometheus    │                │
└──────┬─────────────────────┘                │
       │                                      │
       ▼                                      ▼
┌──────────────────────────────────────────────────────────────┐
│                   PostgreSQL 16 (primaire + replique)         │
│  schémas: core, hr, time, pay, rules, audit, legacy_compat    │
└──────────────────────────────────────────────────────────────┘
       ▲
       │ ETL durant migration seulement
┌──────────────────────────────────────────────────────────────┐
│           Oracle 23ai (M4PROD72 legacy, lecture seule)        │
└──────────────────────────────────────────────────────────────┘
```

### 5.2  Modules (une librairie par répertoire pointé)

```
seeg-engine/
├── api/             implémentations du service gRPC
├── domain/          types de valeur : Money, Rate, Period, EmployeeId, …
├── repo/            pattern Repository sur libpqxx ; un fichier par agrégat
├── rules/           analyseur DSL, AST, vérificateur de types, évaluateur
├── calc/            orchestration paie (par employé + par période)
├── retro/           détection rappels et composition de tranches
├── output/          assemblage bulletin, transfert rendu PDF, comptabilisations GL
├── batch/           constructeurs fichiers batch paiement (par format banque)
├── concurrency/     pool de threads, queue vol de travail, latches, futures
├── observability/   logging structuré (spdlog), metrics (prometheus-cpp), tracing (OpenTelemetry C++)
├── config/          chargeur YAML/env (toml++ ou yaml-cpp)
├── util/            petits aides (date, montant, arrondi, locale)
└── main.cpp         point d'entrée
```

### 5.3  Pile tech et librairies

| Souci | Choix |
|---|---|
| Build               | CMake + Ninja, vcpkg/conan pour deps |
| Cible langage       | C++20 (concepts, ranges, jthread, span) |
| gRPC                | grpc + protobuf |
| HTTP (admin/probes) | drogon ou cpp-httplib |
| Client PostgreSQL   | libpqxx 7+ (pool connexion : implémenter le nôtre autour) |
| Concurrence         | `std::jthread`, `std::stop_token`, `std::latch`, `std::counting_semaphore`, plus queue MPMC personnalisée (ex moodycamel) pour pool vol de travail |
| I/O asynchrone      | Boost.Asio (pour exécuteur gRPC / timers) |
| Logging             | spdlog (sinks asynchrone, formateur JSON) |
| Metrics             | prometheus-cpp |
| Tracing             | OpenTelemetry C++ SDK (exporteur OTLP) |
| Config              | yaml-cpp |
| JSON                | simdjson (lecture), nlohmann::json (écriture) |
| Montant / décimales | classe `Money` personnalisée sur `boost::multiprecision::cpp_dec_float<6>` (ou centimes `int64`) |
| PDF                 | rendu par côté Node via templates Puppeteer/Chromium ; moteur stocke juste valeurs |
| Tests               | Catch2 + GoogleMock |
| Lint / style        | clang-format, clang-tidy, ASan / TSan / UBSan en CI |

### 5.4  Modèle threading

Un **processus unique** avec trois pools de threads :

| Pool | Taille | Rôle |
|---|---|---|
| **threads E/S gRPC** | `min(8, cores)` | Accepter et dispatcher RPCs (CompletionQueues). |
| **Pool workers** | `cores × 2` | Calculs paie par employé (CPU-bound). |
| **Pool BD** (logique) | 64 connexions PG, multiplexées | Détient connexions libpqxx ; workers empruntent / retournent. |

Pourquoi parallélisme par employé ? Parce que **les calculs d'employés sont
mutuellement indépendants** dans une période. L'orchestrateur partitionne une
liste d'employés, confie chunks aux workers, chaque worker :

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

### 5.5  Noyau calcul (par employé)

```cpp
Payslip compute_payslip(const CalcContext& ctx, const rules::EngineCache& cache) {
    // 1. résoudre toutes bases et taux (formules déclarent leurs entrées)
    auto resolver = rules::Resolver{ctx, cache};

    // 2. itérer rubriques en ordre de dépendance (topologique du cache)
    Payslip out{ctx.employee_id, ctx.period_id};
    for (const auto& r : cache.rubriques_in_order()) {
        auto value = resolver.evaluate(r.formula_code);   // retourne Money/Rate/...
        if (!value || (*value == 0 && !r.print_zero)) continue;
        out.lines.emplace_back(make_line(r, *value, resolver.last_inputs()));
    }

    // 3. tranches rétro (rappels)
    for (const auto& retro : retro::detect(ctx)) {
        auto retro_lines = compute_retro_lines(retro, cache);
        out.lines.insert(out.lines.end(), retro_lines.begin(), retro_lines.end());
    }

    // 4. totaux (passage unique sur lignes)
    out.compute_totals();

    return out;
}
```

### 5.6  Règles de concurrence (doivent être respectées par review code et `clang-tidy`)

- Tout état partagé est soit `const` après construction (cache règles) soit
  protégé par `std::shared_mutex`.
- Les connexions BD sont **propriété** d'un seul thread pour la durée d'un
  bulletin ; jamais partagées.
- Pas de variables globales mutables. Configuration passée par référence.
- Tous les loggers et metrics sont thread-safe par conception.
- Annulation : tout RPC longue durée prend un `std::stop_token` et
  vérifie coopérativement entre employés.

### 5.7  Règles de persistance

- Une transaction BD par **bulletin** (pas par période). Les défaillances d'un
  bulletin ne font pas rollback les autres.
- Toutes les écritures sont idempotentes sur `(period_id, employee_id)` — les re-runs
  font `INSERT ... ON CONFLICT (period_id, employee_id) DO UPDATE`.
- `pay.payslip_line` est réécrit en entier à chaque calcul (delete + bulk
  insert) — plus simple et sûr que diffing.
- Tous les montants passent par un seul type `Money` (pas de `double` jamais en
  code métier).

### 5.8  Soucis opérationnels

| Souci | Approche |
|---|---|
| Déploiement | Binaire statique unique dans conteneur slim. Exécuter 2-3 repliques derrière LB gRPC ; travail calcul sticky par période. |
| Rechargement à chaud | `SIGHUP` recharge formules + taux de BD ; calculs en vol continuent avec instantané. |
| Config | Fichier YAML + vars env ; secrets via sidecar Vault. |
| Sauvegardes | Archive continue PG (WAL-E / pgBackRest) ; dumps logiques quotidiens de `pay.*`. |
| Surveillance | Tableaux de bord Prom / Grafana : profondeur queue, durée calc p50/p95, erreurs, saturation connexion BD. |
| Tracing | OTLP → Tempo/Jaeger. Spans par RPC, par employé. |
| Audit | Chaque mutation va via procédures stockées qui capturent `recorded_by`. |
| Sécurité | mTLS entre Node et C++ ; PostgreSQL avec TLS ; rôle-par-microservice avec moindre privilege. |

---

## 6. Architecture interface (Node.js)

### 6.1  Pile

- **Framework :** Next.js 15 (App Router, React Server Components)
- **Langage :** TypeScript 5
- **État :** TanStack Query pour état serveur, Zustand pour état UI local
- **UI :** Tailwind + shadcn/ui (construit sur Radix), recharts pour tableaux de bord
- **i18n :** next-intl (FR primaire, EN fallback)
- **Auth :** NextAuth + OIDC (Keycloak en avant)
- **PDF :** Puppeteer (ou react-pdf) avec template sous `apps/web/pdf-templates/payslip.tsx`
- **WebSocket :** pour progression calcul en direct
- **Tests :** Vitest + Playwright

### 6.2  Modules

```
apps/web/
├── app/
│   ├── (employee)/         libre-service
│   ├── (manager)/          vues équipe
│   ├── (hr)/               opérations paie
│   ├── (admin)/            rubriques, formules, données référence
│   ├── (exec)/             tableaux de bord
│   └── (auth)/
├── components/
├── lib/
│   ├── api/                SDK généré depuis OpenAPI
│   ├── grpc/               (aucun — BFF parle gRPC ; web voit seulement REST)
│   └── auth/
└── pdf-templates/
```

L'app Next.js **ne parle jamais gRPC directement** — tous les appels moteur
vont via le BFF (petit ensemble de Route Handlers Next.js) qui proxy
gRPC ↔ HTTP/JSON.

---

## 7. Intégrité données et "ne cassera pas les anciens rapports"

| Ancien rapport | Ancienne cible query | Nouveau backing |
|---|---|---|
| Bulletin de paie | `M4SFR_AC_HR_PERIOD` (layout cnx2603) | `pay.payslip` + `pay.payslip_line` (colonnes 1-pour-1 via vue legacy) |
| Masse salariale | agrégat sur `M4SFR_AC_HR_PERIOD` | `reporting.mv_masse_salariale` (rafraîchie nuit) |
| Cumul DAS annuel | agrégat sur tranches annuelles | `pay.cumul_das` (maintenu incrementalement) |
| Ordre de paiement | `M4SCO_PAYMEN_ORDER` + `M4SCO_PAYMENT` | `pay.payment_batch` + `pay.payment` |
| Comptabilisation GL | `M4SCO_GL_*` | `pay.gl_posting` |
| Effectifs | comptes sur `STD_HR` jointe à `STD_PERSON` | `reporting.mv_headcount` |
| États fiscaux Gabon | sommes par-rubrique | vue en `legacy_compat` correspondant aux anciennes formes query |

Le schéma **`legacy_compat`** est le contrat : tout rapport qui aujourd'hui
lit `M4SFR_AC_HR_PERIOD` continue à fonctionner inchangé au moins 24
mois après basculement.

---

## 8. Ce que nous avons explicitement choisi vs l'ancien système

| Ancien comportement | Nouveau comportement | Raison |
|---|---|---|
| Table large 679 colonnes pour bulletins | `payslip` + `payslip_line` (ligne par rubrique) | Normalisation standard ; queryable ; plus petit empreinte par ligne |
| `SCO_TOT_EARNINGS=0` tandis que `SCO_NET` peuplé | Totaux calculés de lignes, dénormalisés pour vitesse lecture | Plus de magie "toujours zéro" |
| `M4SFR_HR_PER_B_PAY` vide / `M4SCO_PAYS` 1 ligne | Supprimé ; remplacé par `payslip_line` | Élimine tables fantômes |
| Rappels en lignes supplémentaires même `SCO_DT_PAY` | Rappels = lignes `payslip_line` avec `slice_kind='retro'` et `original_period_id` | Explicite, queryable, réversible |
| Dénormalisation 8 voies en `M4SCO_HR_ROLE` | Divisé en `hr.assignment` + refs FK | Intégrité propre |
| LN4 stocké comme CLOB notation polonaise | Source DSL + AST en `rules.formula`, versionné | Diffable, testable, suivi Git |
| 7 colonnes dénormalisées de langues | Table traduction ou colonne-par-locale seulement où utilisé | YAGNI |
| Clés étrangères souples seulement documentées `M4RDC_RELATIONS` | Vraies contraintes FOREIGN KEY | BD applique intégrité |
| Aux-dump tables (`_OLD`, `_AVAP202409`, `RAUD_*`, `TEMP_*`) | Exclues ; seules tables normalisées | Surface plus petite |
| Charset WE8MSWIN1252 | UTF-8 partout | Moderne |
| Pas de bitemporalité | `tstzrange` + audit système-versionné | Auditable, retraçable |

---

## 9. Hors-champ (pour cette conception)

- Exports réglementaires équivalent DSN/URSSAF — nous les définirons une fois
  que SEEG fournit la spec pour dépôts gabonais.
- Moteur workflow (M4RWF_*) — remplacé par petit modèle tâche attaché à
  processus bulletin / congé / intégration ; détails dans doc séparée.
- Recrutement / formation / compétence (M4SCO_KN_*, M4SCO_DEV_*) — hors
  première vague migration ; peuvent être ajoutés plus tard en montant schémas
  propres à côté `hr`.

---

## 10. Critères d'acceptation

La migration est considérée complète quand :

1. Les 6 bulletins reproduits de février 2026 (cnx2603.pdf) sont
   re-générés de la nouvelle BD — au franc — par le moteur C++,
   bout-en-bout (`POST /api/v1/periods/{id}/calculations` + `GET
   /api/v1/me/payslips/{id}/pdf`).
2. Période complète février 2026 est réconciliée au franc contre
   `M4SFR_AC_HR_PERIOD` legacy pour **tous 8 146 employés**.
3. Trois mois consécutifs d'exécution parallèle produisent totaux identiques
   entre ancien et nouveau pour masse salariale, cumul DAS, fichiers paiements.
4. Toutes histoires utilisateur ouvertes notées MVP sont démontrées et acceptées par SEEG.
5. Les vues `legacy_compat` satisfont 100% de l'inventaire SQL rapports existants
   (audit effectué avant basculement).

---

## 11. Suites ouvertes (suivre dans tableau projet)

- [ ] Confirmer formats exports réglementaires gabonais (équivalent DSN).
- [ ] Décider format fichier banque (Gabon) — parler à BICIG / UGB / BGFI.
- [ ] Décider layout template PDF 1-pour-1 avec bulletin SEEG courant.
- [ ] Définir étapes workflow intégration avec RH SEEG.
- [ ] Décider fournisseur SSO (Keycloak vs. Entra ID).
- [ ] Définir cibles DR / RPO / RTO et dimensionnement capacité (pic : 8 146
      employés × 4 tranches retro × 12 mois ≈ 391k écritures bulletin/année).
- [ ] Inventorier ensemble SQL rapports existants (fermeture `legacy_compat`).
