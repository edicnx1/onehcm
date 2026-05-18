# SEEG META4-PeopleNet — Database Reverse-Engineering Report

**Compiled:** May 2026
**Scope:** Document the current SEEG payroll/HR database (Oracle, schema
`M4PROD72`, ~1500 tables) as discovered from the live import of
`Met4Dump_03042026_080000.dmp`, the META4 documentation, and the successful
reproduction of all six bulletins of `cnx2603.pdf` (period February 2026).
**Audience:** Engineers preparing the new data architecture for the migration
target.

---

## 1. Executive summary

SEEG runs **Meta4 PeopleNet** on Oracle 11.2 (now 23ai in our lab). The
database is a **metadata-driven HR/payroll suite**: ~1500 tables grouped by
family-prefix (`STD_`, `M4SCO_`, `M4SFR_`, `M4RCH_`, `M4RDC_`, `M4RWF_`,
`M4RJS_`, `M4RSC_`, `M4CGA_`).

Payroll for SEEG (Gabon) is implemented as **~356 rubriques** over a small
generic engine. Each rubrique is materialized as one or several **columns**
on two very wide accumulator tables:

- `M4SCO_AC_HR_PERIOD` — 250 cols, 539 121 rows (header per employee/period)
- `M4SFR_AC_HR_PERIOD` — **679 cols**, 524 300 rows (the actual “bulletin”
  storage; every gain, base, taux, montant, cotisation, IRPP step is a column
  prefixed `CGA_BAS_*`, `CGA_RTE_*`, `CGA_MNT_*`, `CGA_TOT_*`)

Calculation logic lives as **LN4 source code** in `M4RCH_RULES3.SOURCE_CODE`
(CLOB) with a compiled **Polish-notation byte stream** in
`M4RCH_RULES2.POLISH_CODE`. Roughly **34 014 rule rows** govern the engine,
of which ~1 700 are payroll rules (`SFR_HRPERIOD_CALC`, `SCO_HRPERIOD_CALC`,
`SFR_DIF_HRPERIOD_CALC`, `SCO_HRROLE_CALC`).

Bulletins are **not** assembled at print-time from a normalized "payslip
lines" table. Instead, `M4SFR_AC_HR_PERIOD` stores the full computed
snapshot column-wise; the print template simply reads `CGA_*` columns and
formats them. This is why `M4SFR_HR_PER_B_PAY` (the documented "payslip
lines" table) is **empty** in the SEEG database.

We verified this by independently reproducing the **6 bulletins** of
`cnx2603.pdf` purely from `M4SFR_AC_HR_PERIOD + M4SCO_AC_HR_PERIOD`:

| Page | Bulletin | Mat. | Name | Net (PDF) | Net (DB) |
|------|----------|------|------|-----------|----------|
| 3 | 1018849 | 8141 | BOUGNOMBO Eudes Ulrich       |   347 147 |   347 147 ✓ |
| 4 | 1018501 | 5745 | ELLA NZOLO Hervé             |   520 198 |   520 198 ✓ |
| 5 | 1018852 | 5633 | MOUSSADJI MATSOUGOU Roger    | 1 636 618 | 1 636 618 ✓ |
| 6 | 1018851 | 5843 | DINZAMBOU MBOULA Roland      | 1 810 630 | 1 810 630 ✓ |
| 7 | 1018850 | 5849 | ANGOUE BEKALE Thierry        | 4 412 359 | 4 412 359 ✓ |
| 8 | 1018848 | 5625 | SIPAMIO BERRE Jean Michel    | 1 440 381 | 1 440 381 ✓ |

Reproduction code: [.tools/render_bulletin.py](.tools/render_bulletin.py).
Output: [.bulletins/](.bulletins).

---

## 2. Database lab environment

Used during the audit; reproducible by anyone re-importing the dump.

| Item | Value |
|---|---|
| RDBMS                | Oracle Database 23ai Free (image `gvenzl/oracle-free:23-slim`) |
| Container            | `seeg-ora`, port 1521 published |
| Source schema        | `M4PROD72` (was Oracle 11.2.0.4 AIX64, charset `WE8MSWIN1252`) |
| Target charset       | `AL32UTF8` (some warnings during impdp, none functional) |
| Tablespaces          | `META4_DATA` (bigfile, 1G→60G autoextend), `META4_INDX` |
| Import user          | `seeg_imp` (DBA + `IMP_FULL_DATABASE`) |
| Import strategy      | `expdp full → impdp` with `REMAP_TABLESPACE M4PROD72→META4_DATA`, `EXCLUDE statistics/db_link/audit/profile`, `PARALLEL=1`, `TABLE_EXISTS_ACTION=SKIP` |
| Lab connection       | `system/ChangeMe_2026 @ localhost:1521/FREEPDB1` |
| Query helper         | [.tools/orq.py](.tools/orq.py) (Python `oracledb` thin driver) |
| Bulletin extractor   | [.tools/dump_bulletins.py](.tools/dump_bulletins.py) |
| Bulletin renderer    | [.tools/render_bulletin.py](.tools/render_bulletin.py) |

> **Tip for follow-up work:** the `sg docker -c "docker exec ... sqlplus … <<EOF"` chain mangles single-quotes and dollar-sign expansions; use the Python helper instead — it is far more reliable for ad-hoc queries.

---

## 3. Cross-cutting database conventions

These patterns appear on almost every table; the migration must accommodate
all of them.

| Pattern | Mechanism |
|---|---|
| Multi-tenancy | `ID_ORGANIZATION CHAR(4)` on every operational row (SEEG = `0000`/`0001`). |
| Effective dating | `DT_START` / `DT_END` (legacy default end = `4000-01-01`). Soft delete = set `DT_END`. |
| Bitemporal history | Twin tables: `M4SCO_X` (current) + `M4SCO_H_X` or `M4SCO_AC_*` (versioned). |
| Audit trio | `ID_APPROLE`, `ID_SECUSER`, `DT_LAST_UPDATE` on every row. |
| 7-language denorm. | Name columns are repeated with suffixes `ENG/FRA/ESP/GER/BRA/ITA/GEN`. |
| Repeating groups | e.g. `M4SCO_HR_ROLE` embeds `SCO_01_…SCO_08_` sub-entities (job, position, cost-center, location, manager, team, responsibility, base salary). |
| Soft FKs | Foreign keys are documented in `M4RDC_RELATIONS` but **rarely enforced** at the DB level — be defensive at ETL time. |
| Currency triplets | `(ID_CURRENCY, CUR_DATE, EX_TYPE)` repeated wherever an amount is stored. |
| Wide tables | `M4SFR_AC_HR_PERIOD` has 679 columns; `M4SCO_HR_ROLE` ~150. |
| Aux dump-only tables | `RAUD_*`, `_OWR`, `_AVAP202409`, `_OLD`, `TEMP_*` — pre-import snapshots; ignore for the new model. |

---

## 4. Functional domains — table map (only the tables that matter for payroll)

### 4.1  Persons / employees

| Table | Rows | Role |
|---|---|---|
| `STD_PERSON`        | 26 570 | Civil identity (name, DOB, SSN, CNSS, CNAMGS, addresses indirectly). |
| `STD_HR`            |  8 146 | Employee header (slim: `STD_ID_HR`, `CGA_NB_ENFANT`, `CGA_NB_CONJOINT`, `STD_ID_SS_CENTER`). |
| `STD_HR_PERIOD`     |  8 264 | Effective-dated employment periods: hire date, seniority, end reasons. |
| `M4SCO_HR_ROLE`     | 24 447 | Effective-dated role assignment: job, position, cost-center, manager, base salary, etc. (8-way repeating group). |
| `M4SFR_H_HR_CAT_SP` |   ?    | History of CSP (Catégorie Socio-Professionnelle) for an employee. |
| `M4SCO_PERSON_BANK` |  4 582 | Banking instructions per employee. |
| `STD_PHONE_FAX` / `STD_ADDRESS` / `STD_EMAIL` | 5 188 / 4 080 / 603 | Contact data. |

**Critical finding for SEEG:** `STD_ID_PERSON == STD_ID_HR == SCO_ID_HR`.
There is **one global employee key** used everywhere. We confirmed for the 6
bulletin matricules. This simplifies the new model dramatically.

### 4.2  Reference data (whitelists driving payroll)

| Table | Rows | Purpose |
|---|---|---|
| `M4SFR_X_CAT_LAB_AG`   |    26 | Catégories Conventionnelles (1..7). |
| `M4CGA_H_ECHELON`      |   267 | Cat-Échelon whitelist (CSP × Échelon → grille). |
| `M4CGA_CAT_EMPLOI`     |   745 | Catalogue des emplois. |
| `M4SCO_SALARY_PLAN`    |   --- | Plans de rémunération. |
| `M4SCO_GRADE_BY_PLA` / `M4SCO_STEP_VALUES` | --- | Grille salariale. |
| `M4CGA_H_BAR_IRPP`     |  ~24  | Barème IRPP par tranche (effective-dated, from 2010-03-01). |
| `STD_LEG_ENT`          |  ---  | Entités légales. |
| `STD_WORK_UNIT`        |  ---  | Unités d'œuvre (hiérarchique). |
| `STD_JOB`              |  ---  | Emplois standard. |

The 2026 IRPP barème (the active one) sits in `M4CGA_H_BAR_IRPP` with
`CGA_OR_BAREME` 12..19, `DT_START='2010-03-01'`. Tranches:

```
0      — 125 000      0 %     mino 0
125 001 — 160 000     5 %     mino 6 250
160 001 — 225 000    10 %     mino 14 250
225 001 — 300 000    15 %     mino 25 500
300 001 — 430 000    20 %     mino 40 500
430 001 — 625 000    25 %     mino 62 000
625 001 — 916 667    30 %     mino 93 250
916 668 — ∞          35 %     mino 139 083
```

### 4.3  Calendar & periods

| Table | Role |
|---|---|
| `M4SCO_HT_PAYS`            | Payroll period header. **294 rows total** (one per (legal-entity, frequency, month)). For Feb 2026: `SCO_DT_ACCRUED='2026-02-25'`, `SCO_DT_START='2026-02-01'`, `SCO_DATE_END='2026-02-28'`, `SCO_NM_PAYFRA='Fevrier 2026'`, `SCO_ID_PAY_STATUS='03'`. |
| `M4SCO_DAY_CALENDAR`       | Jours ouvrés et fériés. |
| `M4SCO_SHIFT*`             | Cycles horaires. |

> Note the period name `Fevrier 2026` is purely textual — the actual key is
> `SCO_DT_ACCRUED` (i.e. the pay date 25 of the month).

### 4.4  Time, absences, leave (inputs to payroll)

| Table | Rows | Role |
|---|---|---|
| `M4SFR_H_HR_WKH`        | 1 836 100 | Working-hour history (theoretical + worked). |
| `M4SCO_REAL_TM_PRD`     | 1 800 600 | Saisies temps réel. |
| `M4SFR_H_HR_OVERTIM`    | 1 012 034 | Heures supplémentaires (8 majoration rates: 115/135/140/160/225/325 …). |
| `M4SFR_H_DETAIL_VAC`    |   967 092 | Détail congés. |
| `M4SCO_INCIDEN_PER`     |   748 000 | Incidences (absences) par période. |
| `M4SCO_INCIDENCE`       |    ---    | Catalogue des incidences. |
| `M4SCO_LN_QUOTAS`       |   369 900 | Soldes congés / quotas. |

These feed the payroll as **bases** (`SFR_NUM_HRS_MON_SA = 173.33`,
`SFR_NUM_WEEKLY_DAY = 22`, `SFR_DAYS_N_VAC_*`, etc.).

### 4.5  Payroll rubriques & engine

| Table | Rows | Role |
|---|---|---|
| `M4RCH_PAYROLL_ITEM`   |    356 | **Rubrique catalog** — name + classification. Distribution: 159 `80_ELEMENTS_NETS`, 148 `10_ELEMENTS_BRUTS`, 46 `50_COTISATIONS`, 3 `90_AUTRES`. |
| `M4RCH_PI_CLASSIF`     |    ---  | Top-level classifications. |
| `M4RCH_PI_SUBCLASS`    |    ---  | Sub-classifications (e.g. `570_AUTRES_CHARGES`). |
| `M4RCH_PI_TEMPLATES`   |    ---  | Rubrique templates (8 structural types, see §6.4 below). |
| `M4RCH_RULES`          | 34 014 | **Rule registry.** One row per (`ID_TI`, `ID_ITEM`, `ID_RULE`, `DT_START`). Top `ID_TI`: `SFR_HRPERIOD_CALC` (802), `SCO_HRPERIOD_CALC` (739), `SFR_DIF_HRPERIOD_CALC` (147), `SCO_HRROLE_CALC` (77). |
| `M4RCH_RULES2`         |  same  | **Compiled Polish-notation byte stream** (`POLISH_CODE` CLOB). |
| `M4RCH_RULES3`         |  same  | **LN4 source** (`SOURCE_CODE` CLOB). |
| `M4RCH_PI_TMPL_RU1`    |  ---  | Template rules (`SOURCE_CODE` CLOB). |
| `M4RCH_ITEMS` / `_1` / `_OWR` | 155k | Metadata about every item/symbol the engine knows about. |

### 4.6  Payroll outputs (the bulletins themselves)

This is the most important section for migration.

| Table | Cols × Rows | Role |
|---|---|---|
| **`M4SCO_AC_HR_PERIOD`**  | **250 × 539 121** | Bulletin **header** per (employee, pay-date, slice). Standard fields (`SCO_NET`, `SFR_TOT_GROSS_MONT`, `SFR_BASE_SALARY`, `SFR_HRLY_RTE_BAS_S`, `SFR_NUM_HRS_MON_SA`, `SFR_TOT_GR_MAL_PAY`, `SFR_TOT_GRO_VAC_PA`). Note: `SCO_TOT_EARNINGS` and `SCO_TOT_DEDUCTIONS` are **always 0** — SEEG never populates them. |
| **`M4SFR_AC_HR_PERIOD`**  | **679 × 524 300** | The bulletin **body**. Every rubrique value is a column. |
| `M4SCO_AC_HR_PERIO2`      | 189 × 529 100 | Sibling header — additional fields (loan pay-off, `SFR_TRENTIEME_VISU`, etc.). |
| `M4SCO_AC_HR_ROLE`        | --- × 515 424 | Per-role × period accumulator. |
| `M4SFR_AC_HR_ROLE`        | --- × 518 600 | French/Gabon side per-role. |
| `M4SCO_PERIO_VALUES`      | --- × 56 613 | **Variable inputs** for the period (uses `STD_ID_HR`, keyed by `ID_DMD`/`ID_DMD_COMPONENT`). Empty for the 6 bulletins (no overrides). |
| `M4SFR_HR_PER_B_PAY`      | --- × 0 | Documented "payslip lines" table — **empty** in SEEG. |
| `M4SCO_PAYS`              | --- × 1 | Documented per-line storage — **never used**. |
| `M4SCO_PAYMENT`           | 451 633 | Paiements émis. |
| `M4SCO_PAYMEN_ORDER`      | 466 300 | Ordres de paiement. |
| `M4SCO_GL_*`              | --- | Comptabilisation paie → GL. |

#### Anatomy of `M4SFR_AC_HR_PERIOD` columns

Three deterministic prefixes encode the rubrique value:

| Prefix | Meaning | Example |
|--------|---------|---------|
| `CGA_BAS_<x>` | Base / assiette | `CGA_BAS_ANC = 353 000` |
| `CGA_RTE_<x>` | Taux             | `CGA_RTE_ANC = 0.03` |
| `CGA_MNT_<x>` | Montant          | `CGA_MNT_ANC = 10 590` |
| `CGA_TOT_<x>` | Cumul / total    | `CGA_TOT_BRUT = 369 590` |
| `CGA_NBR_<x>` | Nombre / quantité | `CGA_NB_PAIE_ANNUEL = 2` |
| `CGA_ID_<x>`  | Identifiant      | `CGA_ID_COLLEGE = 'E'` |

Plus identification fields: `CGA_ID_COLLEGE` (E/M/C), `CGA_ID_CAT_CONV` (1..7),
`CGA_ID_CAT_SALAIRE`, `CGA_ID_DIRECTION`, `CGA_ID_CODE_SERVIC`,
`CGA_ID_WORK_UNIT`, `CGA_ID_ECH_SALAIRE`, `CGA_NB_PART_FISCAL`.

The bulletin header is identified by composite key
`(ID_ORGANIZATION, SCO_ID_HR, SCO_OR_HR_PERIOD, SCO_DT_PAY,
 SCO_PAY_FREQ_PAY, ID_CURRENCY)`, with `SCO_DT_START_SLICE` discriminating
slices when the bulletin contains a **rappel** (retro adjustment).

### 4.7  Banking & disbursement

| Table | Rows | Role |
|---|---|---|
| `M4SCO_PERSON_BANK` |  4 582 | Coordonnées bancaires employé. |
| `M4SCO_COMPANY_BANK`|  ---   | Comptes bancaires SEEG émetteurs. |
| `M4SCO_PAYMENT`     | 451 633 | Lignes de paiement. |
| `M4SCO_PAYMEN_ORDER`| 466 300 | Ordres de paiement par batch. |
| `M4SCO_PAY_TRANSMIS`|  ---   | Transmissions bancaires. |

### 4.8  CGA-specific (Gabon utilities accounting)

These are SEEG-specific extensions feeding "non-imposable" benefits and
billing reconciliations.

| Table | Rows | Role |
|---|---|---|
| `M4CGA_ITI_ELEC_EAU`  | 682 800 | Itinéraires eau/électricité (avantage en nature). |
| `M4CGA_ITI_ASSURANC`  | 126 756 | Itinéraires assurance. |
| `M4CGA_PERIM_ROLE`    |  10 800 | Périmètres par rôle. |
| `M4CGA_H_BAR_IRPP`    |     24  | Barème IRPP. |
| `M4CGA_H_ECHELON`     |    267  | Échelons salaire. |
| `M4CGA_CAT_EMPLOI`    |    745  | Catégories d'emploi. |

---

## 5. The payroll engine — pseudo-code

### 5.1  Engine structure (META4 model)

```
ExecuteGroup("SCO_HRPERIOD_CALC")  -- generic engine, ~739 rules
ExecuteGroup("SFR_HRPERIOD_CALC")  -- French/Gabon localization, ~802 rules
ExecuteGroup("SFR_DIF_HRPERIOD_CALC") -- retroactivity / rappels, ~147 rules
ExecuteGroup("SCO_HRROLE_CALC")    -- per-role pre-aggregations, ~77 rules
```

Each "rule" is a single LN4 statement (often `Return(<expr>)`) tied to one
target item via `(ID_TI, ID_ITEM)`. The engine resolves dependencies among
items by name and walks the rule graph in topological order. A typical rule
row in `M4RCH_RULES`:

```
ID_TI    = 'SFR_HRPERIOD_CALC'
ID_ITEM  = 'CGA_MNT_ANC'
ID_RULE  = 'RULE_MNT_BAS_C_TX_NC'
DT_START = 2005-05-25
RULE_ORDER = NULL    -- engine derives from item dependency graph
ID_PRIORITY = 0
IS_RETROACTIVITY = 0
```

### 5.2  Real LN4 source examples (from `M4RCH_RULES3`)

```ln4
-- CGA_BAS_ANC (base ancienneté = salaire de base théorique)
'return(round((CGA_COEF_EMPLOI*CGA_COEF_ENT_SORT*CGA_COEF_PRES_EFF
              * SFR_HRROLE_CALC.SFR_BASE_SALARY_FULL_TIME_THEO),2))
return(Round(SFR_BASE_SALARY, CGA_NUM_DEC_ROUND))

-- CGA_MNT_ANC (montant ancienneté)
Return(Round((CGA_RTE_ANC * CGA_BAS_ANC * CGA_DRT_ANC), CGA_NUM_DEC_ROUND))

-- CGA_MNT_CNSS_EMP (CNSS salariale)
ret = Round((CGA_RTE_CNSS_EMP * CGA_BAS_CNSS_MOIS), CGA_NUM_DEC_ROUND)
Return(ret)

-- CGA_MNT_CNAMGS_EMP (CNAMGS salariale, gated by contract type)
ret = 0
if SFR_ID_CONT_TYPE = "CDI" or SFR_ID_CONT_TYPE = "CDD" then
    ret = Round((CGA_RTE_CNAMGS_EMP * CGA_BAS_CNAMGS), CGA_NUM_DEC_ROUND)
endif
Return(ret)

-- CGA_ISR (IRPP/ISR)
if CGA_HR_PERIOD.STD_ID_HR_TYPE = "03" then return(0)
if SFR_PR_INT_WORK_CONTRACT.STD_ID_CONT_TYPE <> "CDI" then return(0)
ddb = SCO_HR_PERIOD.STD_DT_START
dfn = SCO_HR_PERIOD.STD_DT_END
tau_isr = round(SFR_HRROLE_CALC.CGA_RTE_ISR/100, SFR_NUM_DEC_ROUND_RATES)
CGA_MOY_12_DERN_MOIS.begin()
If CGA_MOY_12_DERN_MOIS.count() <> 0 then
    if DateDiff(ddb, dfn, m4_month) >= 12 then
        baseisr    = CGA_MOY_12_DERN_MOIS.CGA_TOT_BAS_ISR
        anc_isr_cp = CGA_ANC_ISR_CP
        Mnt_isr    = baseisr * tau_isr * anc_isr_cp
        return(round(Mnt_isr, CGA_NUM_DEC_ROUND))
    endif
endif
Return(0)
```

> **Lesson:** the rules are short and composable. Most are one-liners over
> already-resolved bases and rates. The hard part is **computing the bases**
> (legal cap, prorata absence, ETP, retro slices) — those bases are
> themselves the output of upstream rules.

### 5.3  High-level engine pseudo-code

The following describes how a bulletin is produced for one employee × one
period, end-to-end:

```pseudo
function calc_period(emp_id, period):
    -- 1. Load context
    hr        = STD_HR[emp_id]
    role      = current(M4SCO_HR_ROLE,    emp_id, period.dt_pay)
    contract  = current(M4SFR_PR_INT_WORK_CONTRACT, emp_id, period.dt_pay)
    cat_conv  = current(M4SFR_X_CAT_LAB_AG, role.cat_conv)
    grid      = current(M4SCO_STEP_VALUES,  role.salary_plan, role.grade, role.step)
    parts     = compute_parts_fiscales(hr.NB_CONJOINT, hr.NB_ENFANT)

    -- 2. Inputs for the period
    inputs    = M4SCO_PERIO_VALUES   where emp_id, period       -- variables
    presence  = aggregate(M4SFR_H_HR_WKH, emp_id, period)       -- heures
    overtime  = aggregate(M4SFR_H_HR_OVERTIM, emp_id, period)   -- heures sup
    absences  = aggregate(M4SCO_INCIDEN_PER, emp_id, period)    -- jours d'absence

    -- 3. Determine slices (current + retro)
    slices    = build_slices(emp_id, period, M4SFR_DIF_HRPERIOD_CALC.find_retros())
    for slice in slices:
        ctx = init_ctx(emp_id, slice, role, contract, grid, inputs, presence, overtime, absences)

        -- 4. Run each rule group in dep order (engine resolves DAG over CGA_*)
        run_group("SCO_HRROLE_CALC",     ctx)   -- 77 rules: SFR_BASE_SALARY_FULL_TIME, ETP coefs, etc.
        run_group("SCO_HRPERIOD_CALC",   ctx)   -- 739 rules: scaffolding
        run_group("SFR_HRPERIOD_CALC",   ctx)   -- 802 rules: gains, cotisations, IRPP, totals
        if slice.is_retro:
            run_group("SFR_DIF_HRPERIOD_CALC", ctx)  -- diffs vs original

        -- 5. Persist bulletin row
        write M4SCO_AC_HR_PERIOD  from ctx
        write M4SCO_AC_HR_PERIO2  from ctx
        write M4SFR_AC_HR_PERIOD  from ctx           -- 679 cols!
        write M4SCO_AC_HR_ROLE    per role from ctx
        write M4SFR_AC_HR_ROLE    per role from ctx

    -- 6. Payment + GL
    write M4SCO_PAYMENT          (sum of slices.SCO_NET, bank coords)
    write M4SCO_PAYMEN_ORDER     (batch envelope)
    write M4SCO_GL_HR_PERIOD     (postings)
```

### 5.4  Reference calculation order (SEEG, Gabon)

Per `Documentation parametrage moteur paie.pdf` and verified against the
bulletins:

```
01. Salaire de base (SFR_BASE_SALARY) ← grille [CSP × Échelon × CatSal]
02. Coefficients (CGA_COEF_EMPLOI, CGA_COEF_ENT_SORT, CGA_COEF_PRES_EFF)
03. Ancienneté: CGA_BAS_ANC = SFR_BASE_SALARY
                CGA_RTE_ANC = barème(années_anc)         (typ. 0.03)
                CGA_MNT_ANC = bas × rte × droit
04. Prime d'assiduité, prime d'ancienneté, prime de rendement (Base × Taux)
05. Avantages en nature (logement 6%, domesticité 5%, eau-élec 5%)
   - imposable: CGA_MNT_AV_NAT
   - non imposable: CGA_MNT_LOG_T_NIMP, CGA_MNT_VEH_T_NIMP
06. Indemnités fixes (transport, formation, fonction, casi)
07. Heures supplémentaires (8 taux: 115/135/140/160/225/325 …)
08. Congés (1/26 × base × jours pris)
09. Bonuses & exceptional events (variable inputs from M4SCO_PERIO_VALUES)

10. CGA_TOT_BRUT  = Σ rubriques imposables (Tableau 1)

11. Cotisations sociales (avec plafonds 2026):
    CGA_BAS_CNSS_MOIS = min(CGA_TOT_BRUT, 1 500 000)
    CGA_MNT_CNSS_EMP  = CGA_BAS_CNSS_MOIS * 0.05
    CGA_MNT_CNSS_COMP = CGA_BAS_CNSS_MOIS * 0.18
    CGA_BAS_CNAMGS    = min(CGA_TOT_BRUT, 2 500 000)
    CGA_MNT_CNAMGS_EMP= CGA_BAS_CNAMGS * 0.02      -- gated CDI/CDD only
    CGA_MNT_CNAMGS_COM= CGA_BAS_CNAMGS * 0.041
    CGA_BAS_TCS       = (CGA_TOT_BRUT - CGA_MNT_CNSS_EMP - CGA_MNT_AV_NAT) capped 1 800 000
    CGA_MNT_TCS       = barème_TCS(CGA_BAS_TCS)
    CGA_MNT_FNH       = CGA_BAS_CNSS_MOIS * 0.02   -- patronal
    CGA_MNT_CFP       = CGA_BAS_CNSS_MOIS * 0.005  -- patronal

12. IRPP / ISR:
    base_imp = (CGA_TOT_BRUT - CGA_MNT_CNSS_EMP - CGA_MNT_AV_NAT) * 0.80
    base_par_part = base_imp / CGA_NB_PART_FISCAL
    tranche = lookup M4CGA_H_BAR_IRPP for base_par_part
    irpp_par_part = base_par_part * tranche.RTE - tranche.MINO
    CGA_ISR = round(irpp_par_part * CGA_NB_PART_FISCAL)
    CGA_MNT_PROV_ISR = provision (cf. règle CGA_ISR avec lissage 12 mois)

13. CGA_TOT_NET = CGA_TOT_BRUT - Σ(cotisations salariales) - CGA_ISR
14. CGA_TOT_NET_MOIS = CGA_TOT_NET
                     + Σ(non imposables: transport, logement nimp, véhicule nimp)
                     - Σ(retenues: acomptes, prêts, ticket resto)
                     ≡  M4SCO_AC_HR_PERIOD.SCO_NET    (vérifié sur 6 bulletins)
```

### 5.5  Rappels (retroactive adjustments)

When the engine detects retroactive elements (collective agreement
indexation, late attendance updates), it produces additional rows on the
**same `SCO_DT_PAY`** with different `SCO_DT_START_SLICE`:

| Example: matricule 5849, pay date 2026-02-25 | `SCO_DT_START_SLICE` | `SCO_NET` |
|----|----|---:|
| Current month     | 2026-02-01 | (Feb 2026 net) |
| Rappel juin 2025  | 2025-06-01 |  (diff vs juin 2025) |
| Rappel juillet 25 | 2025-07-01 |  (diff) |
| Rappel août 2025  | 2025-08-01 |  (diff) |
| **TOTAL bulletin**| —          | **4 412 359** |

The bulletin sums all slices for the same `SCO_DT_PAY`. Our renderer
reproduces this aggregation by `SUM` over numeric columns, taking the first
non-null for identification fields.

---

## 6. The payslip — what's printed and where each value comes from

The SEEG bulletin (cnx2603.pdf) is composed of:

### 6.1  Header (identification)

| Bulletin field | Source |
|---|---|
| Numéro de bulletin    | (Print-time sequence; not in DB tables we need) |
| Période               | `M4SCO_HT_PAYS` joined on `SCO_DT_ACCRUED = SCO_DT_PAY` (`SCO_NM_PAYFRA`) |
| Date de paiement      | `M4SCO_AC_HR_PERIOD.SCO_DT_PAY` |
| Matricule             | `STD_PERSON.STD_ID_PERSON` (= `STD_ID_HR` = `SCO_ID_HR`) |
| Nom et prénoms        | `STD_PERSON.STD_N_FAM_NAME_1` + `STD_N_FIRST_NAME` |
| Date de naissance     | `STD_PERSON.STD_DT_BIRTH` |
| N° CNSS               | `STD_PERSON.CGA_CNSS` |
| N° CNAMGS             | `STD_PERSON.STD_SS_NUMBER` |
| Date d'embauche       | `STD_HR_PERIOD.STD_DT_START` (min) |
| Ancienneté            | `STD_HR_PERIOD.SFR_DT_SENIORITY` |
| Conjoints / Enfants   | `STD_HR.CGA_NB_CONJOINT` / `CGA_NB_ENFANT` |
| Parts fiscales        | `M4SFR_AC_HR_PERIOD.CGA_NB_PART_FISCAL` |
| Collège (E/M/C)       | `M4SFR_AC_HR_PERIOD.CGA_ID_COLLEGE` |
| Cat. conv.            | `M4SFR_AC_HR_PERIOD.CGA_ID_CAT_CONV` |
| Échelon               | `M4SFR_AC_HR_PERIOD.CGA_ID_ECH_SALAIRE` |
| Direction / Service   | `CGA_ID_DIRECTION` / `CGA_ID_CODE_SERVIC` |
| Unité                 | `CGA_ID_WORK_UNIT` |
| Province              | `CGA_ID_PROVINCE` |
| Banque                | `M4SCO_PERSON_BANK` |

### 6.2  Tableau 1 — Gains imposables (BRUT IMPOSABLE)

| Rubrique | Base | Taux | Montant |
|---|---|---|---|
| Salaire de base                | `CGA_BAS_SAL_DU_MOI`     |  —                  | `CGA_MNT_SAL_DU_MOI` |
| Ancienneté                     | `CGA_BAS_ANC`            | `CGA_RTE_ANC`       | `CGA_MNT_ANC`        |
| Prime d'assiduité              | `CGA_BAS_PRM_ASSIDU`     | `CGA_RTE_PRM_ASSIDU`| `CGA_MNT_PRM_ASSIDU` |
| Indemnité de fonction          | `CGA_BAS_FONCTION`       | `CGA_RTE_INDEM_FONC`| `CGA_MNT_FONCTION`   |
| Indemnité de représentation    | `CGA_BAS_INDEM_REPR`     | `CGA_RTE_INDEM_REPR`| `CGA_MNT_INDEM_REPR` |
| Indemnité de formation         | `CGA_BAS_IDEM_FORM`      | `CGA_RTE_INDEM_FORM`| `CGA_MNT_IDEM_FORM`  |
| Indemnité de stage             | …                        | `CGA_RTE_INDEM_STAGE`| …                   |
| Avantages en nature (imposable)| `CGA_BAS_AV_NAT`         | `CGA_RTE_AV_NAT`    | `CGA_MNT_AV_NAT`     |
| Heures supplémentaires (×8 taux)| `CGA_RT_MAJO_HRS_N_`, …  | various             | various              |
| Congés payés                   | `CGA_BAS_PROV_CP_*`      | `CGA_RTE_RET_ANT_CP`| `CGA_BRUT_CP`        |
| **TOTAL BRUT**                 |                          |                     | **`CGA_TOT_BRUT`**   |

### 6.3  Tableau 2 — Cotisations salariales

| Rubrique | Base | Taux | Montant |
|---|---|---|---|
| CNSS salariale  | `CGA_MNT_BASE_CNSS`  | `CGA_RTE_CNSS_EMP`   (5%)   | `CGA_MNT_CNSS_EMP` |
| CNAMGS salariale| `CGA_TOT_BAS_CNSS`   | `CGA_RTE_CNAMGS_EMP` (2%)   | `CGA_MNT_CNAMGS_EMP` |
| TCS             | `CGA_BAS_TCS`        | (barème)                    | `CGA_MNT_TCS` |
| IRPP / ISR      | `CGA_BAS_IRPP`       | `CGA_RTE_ISR_TOT`   (35%)   | `CGA_ISR` |
| **TOTAL retenues**|                    |                             | (somme) |

### 6.4  Tableau 5 — Indemnités non imposables (rajoutées au net)

| Rubrique | Montant |
|---|---|
| Indemnité de transport            | `CGA_MNT_INDEM_TRAN` |
| Indemnité de logement non imposable| `CGA_MNT_LOG_T_NIMP` |
| Indemnité de véhicule non imposable| `CGA_MNT_VEH_T_NIMP` |
| Indemnité de représentation/CASI  | `CGA_MNT_CASI_RS` |
| Total non imposables              | `CGA_TOT_IND_N_IMP` |

### 6.5  Tableau 9 — Cotisations patronales (pour mémoire)

| Rubrique | Base | Taux | Montant |
|---|---|---|---|
| CNSS patronale  | `CGA_MNT_BASE_CNSS` | `CGA_RTE_CNSS_COMP`  (18%)  | `CGA_MNT_CNSS_COMP` |
| CNAMGS patronale| `CGA_TOT_BAS_CNSS`  | `CGA_RTE_CNAMGS_COM` (4.1%) | `CGA_MNT_CNAMGS_COM` |
| FNH             | `CGA_BAS_COTIS_FNH` | `CGA_RTE_COTIS_FNH`  (2%)   | `CGA_MNT_COTIS_FNH` |
| CFP             | `CGA_BAS_CFP_COMP`  | `CGA_RTE_CFP_COMP`   (0.5%) | `CGA_MNT_CFP_COMP` |
| Allocations familiales | (taux affiché) | `CGA_RTE_ALLOC_FAM` |  — |

### 6.6  Pied de bulletin — Récapitulatif

| Ligne | Source |
|---|---|
| TOTAL BRUT             | `CGA_TOT_BRUT` |
| TOTAL RETENUES         | Σ Tableau 2 |
| TOTAL NON IMPOSABLES   | `CGA_TOT_IND_N_IMP` |
| NET IMPOSABLE          | `CGA_TOT_NET` |
| **NET À PAYER**        | `M4SCO_AC_HR_PERIOD.SCO_NET` ≡ `M4SFR_AC_HR_PERIOD.CGA_TOT_NET_MOIS` |
| Cumul DAS (annuel)     | `CGA_CUM_DAS_TCS`, `CNSS_E`, `IND_NI`, `CONGES`, `INDIMP`, `AV_NAT`, `SALAIR` |

### 6.7  Generation pseudo-query (current state)

```sql
-- One bulletin = one (employee, pay-date), summing slices
WITH slices AS (
    SELECT *
      FROM M4PROD72.M4SFR_AC_HR_PERIOD
     WHERE SCO_ID_HR = :emp_id
       AND SCO_DT_PAY = :pay_date
)
SELECT
    -- Identification (constants across slices)
    MAX(CGA_ID_COLLEGE)        AS college,
    MAX(CGA_ID_CAT_CONV)       AS cat_conv,
    MAX(CGA_ID_ECH_SALAIRE)    AS echelon,
    MAX(CGA_ID_DIRECTION)      AS direction,
    MAX(CGA_NB_PART_FISCAL)    AS parts_fiscales,

    -- Gains
    SUM(CGA_MNT_SAL_DU_MOI)    AS salaire_base,
    SUM(CGA_MNT_ANC)           AS anciennete,
    SUM(CGA_MNT_PRM_ASSIDU)    AS prime_assiduite,
    SUM(CGA_MNT_AV_NAT)        AS av_nature,
    SUM(CGA_MNT_INDEM_TRAN)    AS transport,
    SUM(CGA_MNT_LOG_T_NIMP)    AS logement_nimp,
    SUM(CGA_MNT_VEH_T_NIMP)    AS vehicule_nimp,
    SUM(CGA_MNT_CASI_RS)       AS casi,
    SUM(CGA_TOT_BRUT)          AS total_brut,
    SUM(CGA_TOT_IND_N_IMP)     AS total_nimp,

    -- Cotisations salariales
    SUM(CGA_MNT_CNSS_EMP)      AS cnss_sal,
    SUM(CGA_MNT_CNAMGS_EMP)    AS cnamgs_sal,
    SUM(CGA_MNT_TCS)           AS tcs,
    SUM(CGA_ISR)               AS irpp,

    -- Cotisations patronales
    SUM(CGA_MNT_CNSS_COMP)     AS cnss_pat,
    SUM(CGA_MNT_CNAMGS_COM)    AS cnamgs_pat,
    SUM(CGA_MNT_COTIS_FNH)     AS fnh,
    SUM(CGA_MNT_CFP_COMP)      AS cfp,

    -- Net
    SUM(CGA_TOT_NET)           AS net_imposable,
    SUM(CGA_TOT_NET_MOIS)      AS net_a_payer
FROM slices;
```

---

## 7. Rubrique structural typology (META4 templates)

Per `Rubriqu_Paie.pdf` and confirmed by browsing `M4RCH_PI_TEMPLATES`, every
rubrique conforms to **one of 8 templates**:

| # | Template | Stored as | Example |
|---|---|---|---|
| a | Montant seul                       | `CGA_MNT_<x>` only                 | retenue ticket-resto |
| b | Droit + Montant                    | `CGA_DRT_<x>`, `CGA_MNT_<x>`       | acompte |
| c | Base × Taux                        | `CGA_BAS_<x>`, `CGA_RTE_<x>`, `CGA_MNT_<x>` | CNSS salariale |
| d | Droit + Base × Taux                | `CGA_DRT_<x>`, … | prime conditionnelle |
| e | Droit + Base + (NonImp/Imp split)  | base + 2 montants                  | indemnité logement |
| f | Droit + Base × Taux ETP            | + coef ETP                         | salaire de base ETP |
| g | Nombre × Taux                      | `CGA_NB_<x>`, `CGA_RTE_<x>`, `CGA_MNT_<x>` | heures sup |
| h | Base → Montant via formule complexe| LN4 dans `M4RCH_RULES3`            | IRPP, TCS |

---

## 8. Findings, anomalies, and risks for the migration

### 8.1  Things that are simpler than expected

1. **Single employee key.** `STD_ID_PERSON = STD_ID_HR = SCO_ID_HR`. No
   join-soup, no surrogate-vs-business-key disambiguation.
2. **Period model is a header table.** `M4SCO_HT_PAYS` is the canonical
   period registry; pay date = period identity. Only **294 rows** total.
3. **Bulletin reproduction is one query.** As shown in §6.7 — no need to
   re-execute the engine to re-print.
4. **Rubrique catalog is small.** 356 rubriques in
   `M4RCH_PAYROLL_ITEM`, of which only ~80 actually feed the bulletin.

### 8.2  Things that are harder than expected

1. **Bulletin storage is column-wise, not row-wise.** Migration to a normal
   `payslip_lines(payslip_id, rubrique_code, base, taux, montant)` model
   requires **un-pivoting `M4SFR_AC_HR_PERIOD`** column-by-column. Naming
   convention (`CGA_BAS_<x>` / `CGA_RTE_<x>` / `CGA_MNT_<x>`) makes this
   automatable, but several rubriques (e.g. `CGA_BRUT_CP`, `CGA_NET_A_COMPTE`,
   `CGA_TOT_BS_RTE_JCP`) deviate from the pattern and must be hand-mapped.
2. **The "documented" payslip-lines table is empty.** `M4SFR_HR_PER_B_PAY`
   has 0 rows; `M4SCO_PAYS` has 1. SEEG bypasses both.
3. **Standard summary fields are not populated.** `SCO_TOT_EARNINGS` and
   `SCO_TOT_DEDUCTIONS` on `M4SCO_AC_HR_PERIOD` are always 0. Use
   `SCO_NET` + `CGA_TOT_*` instead.
4. **Rappels live on the same pay date.** Multi-row bulletins (e.g. 5849
   with 4 slices) must be aggregated by `SCO_DT_PAY` and discriminated by
   `SCO_DT_START_SLICE`. Slice key: `(ID_ORGANIZATION, SCO_ID_HR,
   SCO_OR_HR_PERIOD, SCO_DT_PAY, SCO_PAY_FREQ_PAY, ID_CURRENCY,
   SCO_DT_START_SLICE)`.
5. **8-way denormalization in `M4SCO_HR_ROLE`.** `SCO_01_…SCO_08_` columns
   collapse 8 sub-entities (job, position, cost-center, location, manager,
   team, responsibility, base salary) into one row. Splitting safely
   requires honoring the order semantics encoded in the suffix.
6. **LN4 → target language transpiler is needed.** ~1 700 payroll rules in
   LN4 source. Most are 1-3 lines; a competent transpiler can ingest 80%+
   automatically. The IRPP rule in §5.2 is among the most complex.
7. **Effective-dating + bitemporality must be a first-class model
   decision** before schema design (use `tstzrange` in PostgreSQL, or
   bi-temporal columns).
8. **Soft FKs.** Foreign keys are documented in `M4RDC_RELATIONS` but
   often not enforced. Add explicit constraints during ETL and reject
   orphans.
9. **Multiple aux-dump tables.** Tables like `M4SCO_PAYMEN_ORDER_AP202410`,
   `M4SFR_AC_HR_PERIOD_AVAP202409`, `RAUD_*_20250513`, `_OWR`, `_OLD`,
   `TEMP_*` are pre-import snapshots — exclude from new model.
10. **Charset migration.** `WE8MSWIN1252 → AL32UTF8` warnings during
    impdp. Spot-check French accents (é, è, à, ô, ç) in person names
    before declaring complete.

### 8.3  Open questions (need SEEG input before locking the new model)

- Are all rubriques in scope, or only the ~80 actually used on bulletins?
- Are there overrides in `M4SCO_PERIO_VALUES` we haven't seen on Feb 2026?
  Sample some other months and employees.
- DSN/URSSAF-equivalent declarations — does Gabon have a regulatory
  filing? `M4SCO_GL_*` tables suggest yes; need spec.
- Loan / advance management — table candidates: `M4SCO_LOAN_*` (not yet
  inspected). The bulletin shows `SCO_LOAN_PAY_OFF=164 000` for matricule
  8141.
- Time-and-attendance integration: is there a feed from a separate T&A
  system, or is `M4SFR_H_HR_WKH` the source of truth?
- Conf.Paie.France6.0.pdf parameter file is missing — request from SEEG to
  validate French-side regulatory behavior we may have inferred.

---

## 9. Tooling produced during this audit

| Path | Purpose |
|---|---|
| [.tools/orq.py](.tools/orq.py)                | Lightweight Oracle query helper (Python `oracledb` thin driver). |
| [.tools/dump_bulletins.py](.tools/dump_bulletins.py) | Dumps all non-zero/null columns of `M4SCO_AC_HR_PERIOD` + `M4SFR_AC_HR_PERIOD` + `M4SCO_AC_HR_PERIO2` + master data per employee, per pay date, into `.bulletins/emp_<id>.json`. |
| [.tools/render_bulletin.py](.tools/render_bulletin.py) | Reproduces text bulletins from the dumped data (validated against cnx2603.pdf). |
| [.bulletins/](.bulletins)                     | Generated artefacts: 6 `.txt` bulletins + 6 raw `.json` dumps. |
| [impdp_full.par](impdp_full.par)              | impdp parameter file with `REMAP_TABLESPACE` + exclusions. |

---

## 10. Recommendations for the new architecture (preview)

These are conclusions, not specifications — the next phase will turn them
into a full target schema.

1. **Adopt a normalized payslip line model.** Replace the 679-column wide
   table with `payslip(id, employee_id, period_id, slice_index, …, total_*)`
   + `payslip_line(payslip_id, rubrique_code, base, taux, montant,
   classification)`. Generate from the existing `CGA_*` columns by
   prefix-driven un-pivot.
2. **Adopt PostgreSQL with bitemporal modelling.** Use `tstzrange` columns
   for effective dating; native multi-tenancy via `tenant_id` +
   row-level security; JSONB for the sparse `CGA_*` payload during the
   migration window.
3. **Externalize the rule engine.** Port LN4 rules to a target-language
   formula engine (TypeScript-based decision tables, or a small DSL). Keep
   the ~80 rubriques used in bulletins as first-class formulas with unit
   tests using the 6 reference bulletins as fixtures.
4. **Reference data first, transactions second.** The 26
   Catégories Conventionnelles, 267 Échelons, IRPP barème, calendar of
   periods — these are small, slow-changing, and underpin everything.
   Migrate and freeze them before transactional data.
5. **Treat the rappel mechanism as first-class.** Model retroactivity as
   first-class slices (`payslip.original_period_id`,
   `slice_kind ∈ {'current','retro'}`) — don't hide it inside totals.
6. **Use the 6 reproduced bulletins as regression fixtures.** Every change
   to rubrique formulas should re-produce the 6 bulletins to the franc.

---

## Appendix A — Verified facts at a glance

- Source schema: `M4PROD72`, Oracle 11.2.0.4 AIX64, charset `WE8MSWIN1252`.
- Total rules: **34 014** in `M4RCH_RULES`; **802 + 739 + 147 + 77 = 1 765**
  payroll rules across the four `*_CALC` groups.
- Total rubriques: **356** in `M4RCH_PAYROLL_ITEM`.
- Bulletin width: **679 columns** in `M4SFR_AC_HR_PERIOD`, of which ~170-200
  are populated per bulletin in our sample.
- Period: `Fevrier 2026` = `SCO_DT_ACCRUED='2026-02-25'` =
  `SCO_DT_PAY='2026-02-25'`.
- IRPP barème (active since 2010-03-01): 8 tranches, top rate 35% above
  916 668 FCFA per part fiscale.
- Payroll cycle: monthly (`SCO_ID_PAY_FREQ='004'`), payment day 25.
- Net amount sources (equivalent): `M4SCO_AC_HR_PERIOD.SCO_NET` =
  `M4SFR_AC_HR_PERIOD.CGA_TOT_NET_MOIS`.
