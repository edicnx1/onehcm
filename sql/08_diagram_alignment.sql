-- =============================================================================
-- 08_diagram_alignment.sql — align baseline formulas with the canonical
--                            "Diagramme du Moteur de Paie SEEG" (May 2026).
--
-- Implements actions 1–7 from the diagram-review of 07_baseline_formulas.sql:
--   (1) BRUT_ELARGI rubrique  = BRUT + INDEM_TRAN + LOG_T_NIMP   (RG-04 SEEG)
--   (2) Fix BASE_CNSS         = min(BRUT_ELARGI, 1 500 000)
--   (3) Add BASE_CNAMGS       = min(BASE_IMP,    2 500 000)  + rebind CNAMGS_*
--   (4) Add BASE_TCS          = max(0, min(BASE_IMP, 1 800 000) − 150 000) + rebind TCS
--   (5) Fix COTIS_FNH base    → BRUT_ELARGI capped at 1 500 000   (CFP unchanged)
--   (6) ISR full RNI pipeline (FIXME: 10 M FCFA annual abatt cap is monthly-prorated)
--   (7) NET_MOIS via sum_section() (FIXME: pending NI / RET enumeration audit)
--
-- Plus the 3 critical alerts from the diagram, with FIXME tags awaiting
-- formal answers from DGI Gabon / DRH / SIRH:
--   (A1) TRANSP_FISC rubrique   — FIXME: 43 000 FCFA/mois imposables
--                                 (CGI Art.91-bis exo = 5 000, SEEG verse 48 000)
--   (A2) core.smc_grid          — FIXME: SMC F3 = 100 000 FCFA (< SMIG légal)
--   (A3) core.anciennete_rate   — FIXME: 12e taux = 0.42 % (placeholder)
--
-- Idempotency / coexistence: the database already carries earlier formula
-- generations (baseline-v1, mined-v1, V2/V3-mining, restored).  The helper
-- pg_temp.install_formula() closes every currently-open formula for a
-- given code at 2026-01-01 and inserts a fresh row at version = max+1.
-- Re-running the script is a no-op when the latest diagram-v2 row already
-- carries the same DSL.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0.  Reference tables for ALERTE-02 (SMC) and ALERTE-03 (ancienneté)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS core.smc_grid (
    -- FIXME alerte-02: SMC observé F3 ≈ 100 000 FCFA est < SMIG légal 180 000
    -- (CTX 2021 Art.203). À clarifier avec DRH avant mise en prod.
    cat_conv_id   SMALLINT NOT NULL,    -- 6 = catégorie F (Maîtrise)
    echelon       SMALLINT NOT NULL,
    smc_amount    NUMERIC(12,2) NOT NULL,
    effective_period DATERANGE NOT NULL DEFAULT daterange('2023-01-01', NULL, '[)'),
    PRIMARY KEY (cat_conv_id, echelon, effective_period)
);

INSERT INTO core.smc_grid(cat_conv_id, echelon, smc_amount) VALUES
    -- FIXME: only F3 is documented in the diagram; full grid pending SIRH
    (6, 3, 100000)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS core.anciennete_rate (
    -- 12 progressive seniority rates per CGA_MNT_ANC computation.
    -- Per the diagram: observed range 0.15 % → 0.42 %.  The 12th rate is
    -- FIXME: undocumented; defaulted to 0.42 % until SIRH confirms.
    level         SMALLINT PRIMARY KEY,           -- 1..12
    years_min     SMALLINT NOT NULL,
    rate_pct      NUMERIC(6,4) NOT NULL,          -- e.g. 0.4200 = 0.42 %
    effective_period DATERANGE NOT NULL DEFAULT daterange('2023-01-01', NULL, '[)')
);

INSERT INTO core.anciennete_rate(level, years_min, rate_pct) VALUES
    ( 1,  2, 0.1500),
    ( 2,  4, 0.1800),
    ( 3,  6, 0.2100),
    ( 4,  8, 0.2400),
    ( 5, 10, 0.2700),
    ( 6, 12, 0.3000),
    ( 7, 14, 0.3300),
    ( 8, 16, 0.3600),
    ( 9, 18, 0.3800),
    (10, 20, 0.4000),
    (11, 22, 0.4100),
    (12, 24, 0.4200)        -- FIXME alerte-03: 12e taux à confirmer SIRH
ON CONFLICT DO NOTHING;

-- -----------------------------------------------------------------------------
-- 1.  New rubriques required by the diagram
-- -----------------------------------------------------------------------------
INSERT INTO pay.rubrique(code, label_fr, label_en, classification, template,
                         display_order, print_on_payslip, section)
VALUES
    -- ALERTE-01: portion fiscalement imposable de l'indemnité transport.
    ('TRANSP_FISC', 'Transport — fraction imposable',  'Transport — taxable share',
        'GAIN_IMP', 'amount',  35, FALSE, 'GAIN_IMP'),
    ('BRUT_ELARGI', 'Brut élargi (assiette CNSS)',     'Extended gross (CNSS basis)',
        'INFO',     'amount', 255, FALSE, 'INFO'),
    ('BASE_IMP',    'Base imposable',                  'Taxable base',
        'INFO',     'amount', 245, FALSE, 'INFO'),
    ('BASE_CNAMGS', 'Assiette CNAMGS plafonnée',       'CNAMGS capped basis',
        'INFO',     'amount', 262, FALSE, 'INFO'),
    ('BASE_TCS',    'Assiette TCS plafonnée',          'TCS capped basis',
        'INFO',     'amount', 264, FALSE, 'INFO'),
    ('RNI',         'Revenu Net Imposable',            'Net taxable income',
        'INFO',     'amount', 325, FALSE, 'INFO'),
    ('AV_NAT_LOG',  'AN Logement (6 % RNI)',           'In-kind housing (6 %)',
        'COT_SAL',  'amount', 305, TRUE,  'COT_SAL'),
    ('AV_NAT_DOM',  'AN Domesticité (5 % NET)',        'In-kind domestic (5 %)',
        'COT_SAL',  'amount', 306, TRUE,  'COT_SAL'),
    ('AV_NAT_EAU',  'AN Eau/Élec (5 % NET)',           'In-kind water/elec (5 %)',
        'COT_SAL',  'amount', 307, TRUE,  'COT_SAL')
ON CONFLICT (code) DO NOTHING;

UPDATE pay.rubrique SET display_order = 245 WHERE code = 'BASE_IMP';
UPDATE pay.rubrique SET display_order = 255 WHERE code = 'BRUT_ELARGI';
UPDATE pay.rubrique SET display_order = 262 WHERE code = 'BASE_CNAMGS';
UPDATE pay.rubrique SET display_order = 264 WHERE code = 'BASE_TCS';
UPDATE pay.rubrique SET display_order = 305 WHERE code = 'AV_NAT_LOG';
UPDATE pay.rubrique SET display_order = 306 WHERE code = 'AV_NAT_DOM';
UPDATE pay.rubrique SET display_order = 307 WHERE code = 'AV_NAT_EAU';
UPDATE pay.rubrique SET display_order = 325 WHERE code = 'RNI';
UPDATE pay.rubrique SET display_order =  35 WHERE code = 'TRANSP_FISC';

-- Legacy AV_NAT is a synthetic *cumul* of in-kind benefits captured by META4;
-- it's NOT a primary GAIN_IMP component (the diagram models the components as
-- the new AV_NAT_LOG / AV_NAT_DOM / AV_NAT_EAU, which are côté retenue salariale
-- not gains).  Counting it as GAIN_IMP makes sum_section() double-count it
-- inside BRUT/BASE_IMP and inflates BASE_CNSS/CNAMGS/TCS/IRPP downstream.
-- Demote it to INFO so it stays visible on bulletins but doesn't enter
-- sum_section("GAIN_IMP").
UPDATE pay.rubrique SET classification='INFO', section='INFO'
 WHERE code='AV_NAT';

-- -----------------------------------------------------------------------------
-- 2.  Helper: install a new (code, dsl) formula at the given cutoff.
--     Closes every overlapping open formula and binding for that code,
--     then inserts a fresh row at version = max+1.  Idempotent.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION pg_temp.install_formula(
    p_code        TEXT,
    p_dsl         TEXT,
    p_description TEXT,
    p_comment     TEXT,
    p_cutoff      DATE DEFAULT '2026-01-01'
) RETURNS VOID
LANGUAGE plpgsql AS $fn$
DECLARE
    v_max      INT;
    v_existing RECORD;
BEGIN
    -- Idempotency: if the latest open diagram-v2 formula already has this DSL, bail.
    SELECT version, dsl_source INTO v_existing
      FROM rules.formula
     WHERE code = p_code AND author = 'diagram-v2'
       AND upper(effective_period) IS NULL
     ORDER BY version DESC
     LIMIT 1;
    IF FOUND AND v_existing.dsl_source = p_dsl THEN
        RETURN;
    END IF;

    -- For every formula whose period reaches into [cutoff, ∞):
    --   * Keep the highest-version row, set its upper bound to p_cutoff
    --     (so it remains valid before the cutoff and ends cleanly there).
    --   * Collapse all other overlapping rows to an empty range so the
    --     exclusion constraint stays happy.
    -- We do step 2 first to avoid intermediate conflicts.
    UPDATE rules.formula
       SET effective_period = daterange(p_cutoff, p_cutoff, '[)')
     WHERE code = p_code
       AND (upper(effective_period) IS NULL OR upper(effective_period) > p_cutoff)
       AND version <> (
           SELECT MAX(version) FROM rules.formula f2
            WHERE f2.code = p_code
              AND (upper(f2.effective_period) IS NULL OR upper(f2.effective_period) > p_cutoff)
       );

    UPDATE rules.formula
       SET effective_period = daterange(
               LEAST(COALESCE(lower(effective_period), p_cutoff), p_cutoff),
               p_cutoff, '[)')
     WHERE code = p_code
       AND (upper(effective_period) IS NULL OR upper(effective_period) > p_cutoff);

    -- Same treatment for bindings.
    UPDATE rules.rubrique_binding
       SET effective_period = daterange(p_cutoff, p_cutoff, '[)')
     WHERE rubrique_code = p_code
       AND (upper(effective_period) IS NULL OR upper(effective_period) > p_cutoff)
       AND formula_version <> (
           SELECT MAX(formula_version) FROM rules.rubrique_binding b2
            WHERE b2.rubrique_code = p_code
              AND (upper(b2.effective_period) IS NULL OR upper(b2.effective_period) > p_cutoff)
       );

    UPDATE rules.rubrique_binding
       SET effective_period = daterange(
               LEAST(COALESCE(lower(effective_period), p_cutoff), p_cutoff),
               p_cutoff, '[)')
     WHERE rubrique_code = p_code
       AND (upper(effective_period) IS NULL OR upper(effective_period) > p_cutoff);

    SELECT COALESCE(MAX(version), 0) INTO v_max
      FROM rules.formula WHERE code = p_code;

    INSERT INTO rules.formula(code, version, description, inputs, output_kind,
                              dsl_source, effective_period, author, comment)
    VALUES (p_code, v_max + 1, p_description, '[]'::jsonb, 'amount',
            p_dsl, daterange(p_cutoff, NULL, '[)'),
            'diagram-v2', p_comment);

    INSERT INTO rules.rubrique_binding(rubrique_code, formula_code, formula_version,
                                       binding_kind, effective_period, note)
    VALUES (p_code, p_code, v_max + 1, 'amount',
            daterange(p_cutoff, NULL, '[)'), 'diagram-v2');
END
$fn$;

-- -----------------------------------------------------------------------------
-- 3.  Install diagram-v2 formulas
-- -----------------------------------------------------------------------------

-- (A1) TRANSP_FISC — FIXME alerte-01 transport fiscal.
SELECT pg_temp.install_formula(
    'TRANSP_FISC',
    -- FIXME alerte-01: SEEG verse 48 000 FCFA/mois dont 5 000 exonérés
    -- (CGI Art.91-bis) ⇒ 43 000 FCFA imposables.  Action : valider DGI Gabon.
    'max(0, prior("INDEM_TRAN") - 5000)',
    'Transport: fraction imposable au-delà du plafond CGI Art.91-bis',
    'FIXME alerte-01 transport fiscal — valider DGI Gabon');

-- (1) BRUT_ELARGI — assiette CNSS / FNH étendue (RG-04 SEEG).
SELECT pg_temp.install_formula(
    'BRUT_ELARGI',
    'prior("BRUT") + prior("INDEM_TRAN") + prior("LOG_T_NIMP")',
    'Brut élargi = BRUT + INDEM_TRAN + LOG_T_NIMP (assiette CNSS RG-04)',
    NULL);

-- BRUT v.next — sum_section based.
SELECT pg_temp.install_formula(
    'BRUT',
    'sum_section("GAIN_IMP") + sum_section("GAIN_NIMP")',
    'Brut total v2 = Σ GAIN_IMP + Σ GAIN_NIMP (sum_section)',
    'Replaces hard-coded prior() chain');

-- BASE_IMP v.next — sum_section, GAIN_IMP only.
SELECT pg_temp.install_formula(
    'BASE_IMP',
    'sum_section("GAIN_IMP")',
    'Base imposable v2 = Σ GAIN_IMP (sum_section)',
    NULL);

-- (2) BASE_CNSS — capped on BRUT_ELARGI.
SELECT pg_temp.install_formula(
    'BASE_CNSS',
    'min(prior("BRUT_ELARGI"), 1500000)',
    'BASE_CNSS = min(BRUT_ELARGI, 1 500 000) — diagramme bloc ③',
    NULL);

-- (3) BASE_CNAMGS — strict brut imposable, plafond 2,5 M.
SELECT pg_temp.install_formula(
    'BASE_CNAMGS',
    'min(prior("BASE_IMP"), 2500000)',
    'BASE_CNAMGS = min(BASE_IMP, 2 500 000) — diagramme bloc ③',
    NULL);

SELECT pg_temp.install_formula(
    'CNAMGS_EMP',
    'round(prior("BASE_CNAMGS") * cnss_rate("CNAMGS_EMP") / 100, 0)',
    'CNAMGS salarial = BASE_CNAMGS × cnss_rate(CNAMGS_EMP)',
    NULL);

SELECT pg_temp.install_formula(
    'CNAMGS_COM',
    'round(prior("BASE_CNAMGS") * cnss_rate("CNAMGS_PAT") / 100, 0)',
    'CNAMGS patronal = BASE_CNAMGS × cnss_rate(CNAMGS_PAT)',
    NULL);

-- (4) BASE_TCS — seuil 150 k, plafond 1,8 M.
SELECT pg_temp.install_formula(
    'BASE_TCS',
    'max(0, min(prior("BASE_IMP"), 1800000) - 150000)',
    'BASE_TCS = max(0, min(BASE_IMP, 1 800 000) - 150 000)',
    'Seuil 150 k, plafond 1,8 M');

SELECT pg_temp.install_formula(
    'TCS',
    'round(prior("BASE_TCS") * cnss_rate("TCS") / 100, 0)',
    'TCS = BASE_TCS × cnss_rate(TCS) — diagramme bloc ④',
    NULL);

-- (5) COTIS_FNH v.next — base = BRUT_ELARGI capped 1,5 M.
SELECT pg_temp.install_formula(
    'COTIS_FNH',
    'round(min(prior("BRUT_ELARGI"), 1500000) * cnss_rate("FNH") / 100, 0)',
    'FNH = min(BRUT_ELARGI, 1 500 000) × cnss_rate(FNH) — diagramme bloc ⑦',
    NULL);

-- Avantages en nature salariaux (diagramme bloc ④).
-- AV_NAT_*_FLAG inputs are populated by the ETL and gate applicability;
-- when absent the PayrollContext returns 0 ⇒ rubrique amount is 0.
SELECT pg_temp.install_formula(
    'AV_NAT_LOG',
    'round(0.06 * (prior("BRUT") - prior("CNSS_EMP")) * AV_NAT_LOG_FLAG, 0)',
    'AN Logement = 6 % × (BRUT - CNSS_EMP) si fourni',
    'Flag input AV_NAT_LOG_FLAG (0/1) toggles applicability');

SELECT pg_temp.install_formula(
    'AV_NAT_DOM',
    'round(0.05 * (prior("BASE_IMP") - prior("CNSS_EMP")) * AV_NAT_DOM_FLAG, 0)',
    'AN Domesticité = 5 % × NET imposable si fourni',
    NULL);

SELECT pg_temp.install_formula(
    'AV_NAT_EAU',
    'round(0.05 * (prior("BASE_IMP") - prior("CNSS_EMP")) * AV_NAT_EAU_FLAG, 0)',
    'AN Eau/Élec = 5 % × NET imposable si fourni',
    -- FIXME RG-03 / Doc p.18 : eau/élec ajouté au brut imposable pour calcul
    -- IRPP puis repris en NI ⇒ rubrique de reprise non encore modélisée.
    'FIXME RG-03 reprise av. fictif eau/élec à séquencer');

-- (6) RNI + ISR full pipeline.
SELECT pg_temp.install_formula(
    'RNI',
    'prior("BASE_IMP") - prior("CNSS_EMP") - prior("AV_NAT_LOG") - prior("AV_NAT_DOM") - prior("AV_NAT_EAU")',
    'Revenu Net Imposable = BASE_IMP - CNSS_EMP - Σ avantages en nature',
    NULL);

SELECT pg_temp.install_formula(
    'ISR',
    -- FIXME (action 6): le plafond d'abattement de 10 000 000 FCFA est ANNUEL
    -- (CGI 2022 Art.94).  Tant que le moteur n'a pas de builtin
    -- `cumul_ytd_cap()` cumulant l'abattement déjà consommé sur l'année,
    -- on prorate mensuellement (10 000 000 / 12 = 833 333) — légèrement
    -- conservateur en début d'année si le RNI varie.  À remplacer par un
    -- vrai cap annuel cumulé dès que le builtin existe.
    'irpp_bracket(min(prior("RNI") * 0.80, 833333) / fiscal_parts(), pay_date) * fiscal_parts()',
    'IRPP = irpp_bracket(min(RNI*0.80, 10M/12) / nb_parts) × nb_parts',
    'FIXME pro-rata mensuel 10M/12; remplacer par cumul YTD');

-- (7) NET_MOIS via sum_section.
SELECT pg_temp.install_formula(
    'NET_MOIS',
    -- FIXME (action 7): l'énumération via sum_section couvre maintenant
    -- toutes les NI (25 rubriques) et toutes les retenues diverses
    -- (49 rubriques) sans listage en dur.  RESTE À AUDITER :
    --   * Tableau N°6 « Assimilés NI » (Avance paie négative, Allocation CP,
    --     Arrondi du mois, Reprise av. fictif eau/élec RG-03, Transp. enfant
    --     NI, 5 fin-de-contrat NI) : doivent-ils tomber dans GAIN_NIMP ou
    --     une nouvelle section ASSIM_NI ?
    --   * RG-03 (eau/élec) : la « reprise » du gain fictif côté net doit
    --     être un RET dédié pour ne pas double-compter.
    'prior("BASE_IMP") + sum_section("GAIN_NIMP") - sum_section("COT_SAL") - sum_section("IRPP") - sum_section("RET")',
    'Net à payer = BASE_IMP + GAIN_NIMP - COT_SAL - IRPP - RET (sum_section)',
    'FIXME audit Tableau N°6 + RG-03 reprise eau/élec');

DROP FUNCTION pg_temp.install_formula(TEXT, TEXT, TEXT, TEXT, DATE);

COMMIT;
