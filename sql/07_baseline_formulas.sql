-- =============================================================================
-- 07_baseline_formulas.sql — hand-authored baseline (v1) for the SEEG payroll
--                            aggregate / bracket rubriques.
--
-- These cover the ~30 rubriques whose value is derived (not directly captured
-- on the assignment) and that the bottom-up miner cannot reliably guess:
--   * GAIN_IMP / GAIN_NIMP pass-throughs (read whatever the ETL captured)
--   * Aggregates: BRUT, NET, NET_MOIS
--   * Bases: BASE_CNSS (capped CNSS base)
--   * Cotisations: CNSS_EMP, CNAMGS_EMP, TCS, CNSS_COMP, CNAMGS_COM, COTIS_FNH, CFP_COMP
--   * IRPP via the bracket lookup (ISR rubrique)
--
-- All formulas are bound on effective_period [2023-01-01, infinity) — supersede
-- by inserting a new (code, version) with a closed-then-open period split.
--
-- Ordering note: pay.payslip_line.display_order normally controls UI ordering,
-- BUT the engine evaluates by display_order too, so we bump aggregates ahead
-- of the cotisations that depend on them.
-- =============================================================================

BEGIN;

-- 1.  Re-order aggregates so they evaluate before cotisations -----------------
UPDATE pay.rubrique SET display_order = 250 WHERE code = 'BRUT';        -- before COT_SAL (300)
UPDATE pay.rubrique SET display_order = 260 WHERE code = 'BASE_CNSS';   -- before COT_SAL
UPDATE pay.rubrique SET display_order = 340 WHERE code = 'NET';         -- between COT_SAL/IRPP (330)
UPDATE pay.rubrique SET display_order = 950 WHERE code = 'NET_MOIS';    -- last RECAP

-- 2.  Pass-through formulas for captured GAIN_IMP / GAIN_NIMP rubriques --------
-- Each rubrique reads its own variable (named after its code) populated by
-- the ETL into pay.payslip_line.amount.  This makes the engine reproducible
-- without the engine having to mine the formula.
DO $$
DECLARE
    r record;
    src text;
BEGIN
    FOR r IN
        SELECT code FROM pay.rubrique
         WHERE section IN ('GAIN_IMP','GAIN_NIMP','RET')
           AND code <> 'BRUT'
    LOOP
        src := r.code;     -- the DSL is just the variable name
        INSERT INTO rules.formula(code, version, description, inputs, output_kind,
                                  dsl_source, effective_period, author, comment)
        VALUES (
            'PT_'||r.code, 1,
            'Pass-through for '||r.code,
            jsonb_build_array(jsonb_build_object('name', r.code, 'type','number')),
            'amount', src, daterange('2023-01-01', NULL, '[)'),
            'baseline-v1', 'auto'
        ) ON CONFLICT DO NOTHING;
        INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                           binding_kind, effective_period, note)
        VALUES (r.code, 'PT_'||r.code, 1, 'amount',
                daterange('2023-01-01', NULL, '[)'), 'baseline-v1 pass-through')
        ON CONFLICT DO NOTHING;
    END LOOP;
END$$;

-- 3.  Aggregate / bracket formulas --------------------------------------------
-- Helper macro: insert one (code, version) formula and bind it to a rubrique.
-- We do it longhand for clarity / one statement per rubrique.

-- BRUT — Total brut imposable + non-imposable
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('BRUT', 1, 'Sum of all gain rubriques (imp + nimp)',
 '[]'::jsonb, 'amount',
 $$prior("SAL_DU_MOI") + prior("ANC") + prior("PRM_ASSIDU") + prior("AV_NAT")
   + prior("IND_LOG_NO") + prior("CASI_RS") + prior("FONCTION") + prior("IDEM_FORM")
   + prior("INDEM_REPR") + prior("INDEM_PREA")
   + prior("INDEM_TRAN") + prior("LOG_T_NIMP") + prior("VEH_T_NIMP")$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', 'Hand-authored baseline');

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('BRUT', 'BRUT', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- BASE_IMP (intermediate) — taxable base = sum of GAIN_IMP only
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('BASE_IMP', 1, 'Taxable base (sum of GAIN_IMP rubriques)',
 '[]'::jsonb, 'amount',
 $$prior("SAL_DU_MOI") + prior("ANC") + prior("PRM_ASSIDU") + prior("AV_NAT")
   + prior("IND_LOG_NO") + prior("CASI_RS") + prior("FONCTION")
   + prior("IDEM_FORM") + prior("INDEM_REPR") + prior("INDEM_PREA")$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', NULL);

-- BASE_CNSS — capped CNSS base (Gabon: 1.5M FCFA monthly cap)
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('BASE_CNSS', 1, 'CNSS base = min(BASE_IMP, 1500000)',
 '[]'::jsonb, 'amount',
 $$min(prior("BASE_IMP"), 1500000)$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', NULL);

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('BASE_CNSS', 'BASE_CNSS', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- CNSS_EMP — salarial CNSS (5%)
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('CNSS_EMP', 1, 'CNSS salarial = BASE_CNSS * cnss_rate(CNSS_EMP)',
 '[]'::jsonb, 'amount',
 $$round(prior("BASE_CNSS") * cnss_rate("CNSS_EMP") / 100, 0)$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', NULL);

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('CNSS_EMP', 'CNSS_EMP', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- CNAMGS_EMP — salarial CNAMGS (2%)
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('CNAMGS_EMP', 1, 'CNAMGS salarial = BASE_IMP * cnss_rate(CNAMGS_EMP)',
 '[]'::jsonb, 'amount',
 $$round(prior("BASE_IMP") * cnss_rate("CNAMGS_EMP") / 100, 0)$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', NULL);

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('CNAMGS_EMP', 'CNAMGS_EMP', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- CNSS_COMP — patronal CNSS (16%)
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('CNSS_COMP', 1, 'CNSS patronal = BASE_CNSS * cnss_rate(CNSS_PAT)',
 '[]'::jsonb, 'amount',
 $$round(prior("BASE_CNSS") * cnss_rate("CNSS_PAT") / 100, 0)$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', NULL);

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('CNSS_COMP', 'CNSS_COMP', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- CNAMGS_COM — patronal CNAMGS (4.1%)
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('CNAMGS_COM', 1, 'CNAMGS patronal = BASE_IMP * cnss_rate(CNAMGS_PAT)',
 '[]'::jsonb, 'amount',
 $$round(prior("BASE_IMP") * cnss_rate("CNAMGS_PAT") / 100, 0)$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', NULL);

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('CNAMGS_COM', 'CNAMGS_COM', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- COTIS_FNH — Fonds national de l'habitat (2% patronal sur BRUT)
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('COTIS_FNH', 1, 'FNH = BRUT * cnss_rate(FNH)',
 '[]'::jsonb, 'amount',
 $$round(prior("BRUT") * cnss_rate("FNH") / 100, 0)$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', NULL);

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('COTIS_FNH', 'COTIS_FNH', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- CFP_COMP — Contribution Formation Professionnelle (0.5% patronal sur BRUT)
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('CFP_COMP', 1, 'CFP = BRUT * cnss_rate(CFP)',
 '[]'::jsonb, 'amount',
 $$round(prior("BRUT") * cnss_rate("CFP") / 100, 0)$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', NULL);

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('CFP_COMP', 'CFP_COMP', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- NET (Net imposable) — base imposable nette = BASE_IMP - CNSS_EMP - CNAMGS_EMP
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('NET', 1, 'Net imposable = BASE_IMP - cotisations salariales',
 '[]'::jsonb, 'amount',
 $$prior("BASE_IMP") - prior("CNSS_EMP") - prior("CNAMGS_EMP")$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', 'Used as input to IRPP and TCS');

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('NET', 'NET', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- ISR (IRPP) — bracket lookup on net imposable
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('ISR', 1, 'IRPP via core.tax_irpp_bracket(NET, pay_date)',
 '[]'::jsonb, 'amount',
 $$irpp_bracket(prior("NET"), pay_date)$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', NULL);

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('ISR', 'ISR', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- TCS — Taxe Complémentaire sur Salaires (5% sur NET)
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('TCS', 1, 'TCS = NET * cnss_rate(TCS)',
 '[]'::jsonb, 'amount',
 $$round(prior("NET") * cnss_rate("TCS") / 100, 0)$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', NULL);

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('TCS', 'TCS', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

-- NET_MOIS (Net à payer) — NET + non-imposables - IRPP - TCS - retenues
INSERT INTO rules.formula(code, version, description, inputs, output_kind, dsl_source, compiled_ast, effective_period, git_ref, author, comment) VALUES
('NET_MOIS', 1, 'Net à payer = NET + GAIN_NIMP - ISR - TCS - retenues',
 '[]'::jsonb, 'amount',
 $$prior("NET") + prior("INDEM_TRAN") + prior("LOG_T_NIMP") + prior("VEH_T_NIMP")
   - prior("ISR") - prior("TCS") - prior("PRET_EP_PR")$$,
 NULL, daterange('2023-01-01', NULL, '[)'),
 NULL, 'baseline-v1', 'Final figure printed on the bulletin');

INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                   binding_kind, effective_period, note)
VALUES ('NET_MOIS', 'NET_MOIS', 1, 'amount', daterange('2023-01-01', NULL, '[)'), 'baseline-v1');

COMMIT;

-- =============================================================================
-- Verification: should report ~30 formulas + bindings (depends on # of GAIN
-- rubriques in pay.rubrique).
--   SELECT COUNT(*) FROM rules.formula           WHERE author = 'baseline-v1';
--   SELECT COUNT(*) FROM rules.rubrique_binding  WHERE note   LIKE 'baseline-v1%';
-- =============================================================================
