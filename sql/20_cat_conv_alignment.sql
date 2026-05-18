-- =============================================================================
-- 20_cat_conv_alignment.sql
-- Aligne core.collective_agreement_category (CatConv 4-14) et la matrice
-- core.cat_conv_indemnity sur la grille conventionnelle SEEG (référence SIRH).
-- =============================================================================

-- Rubriques d'indemnité (idempotent)
INSERT INTO pay.rubrique (code, label_fr, classification, template, display_order, section)
VALUES
    ('IND_LOGEMENT',    'Indemnité de Logement',           'GAIN_IMP', 'amount', 10, 'GAIN_IMP'),
    ('IND_TRANSPORT',   'Indemnité de Transport',          'GAIN_IMP', 'amount', 11, 'GAIN_IMP'),
    ('IND_VEHICULE',    'Indemnité de Véhicule',           'GAIN_IMP', 'amount', 12, 'GAIN_IMP'),
    ('IND_FONCTION',    'Indemnité de Fonction',           'GAIN_IMP', 'amount', 13, 'GAIN_IMP'),
    ('IND_EAU_ELEC',    'Indemnité Eau & Electricité',     'GAIN_IMP', 'amount', 14, 'GAIN_IMP'),
    ('IND_REPRESENT',   'Indemnité de Représentation',     'GAIN_IMP', 'amount', 15, 'GAIN_IMP'),
    ('IND_DOMESTICITE', 'Indemnité de Domesticité',        'GAIN_IMP', 'amount', 16, 'GAIN_IMP'),
    ('IND_RESPONSABIL', 'Indemnité de Responsabilité',     'GAIN_IMP', 'amount', 17, 'GAIN_IMP'),
    ('IND_CONTRAINTE',  'Prime Contraintes d''activité',   'GAIN_IMP', 'amount', 18, 'GAIN_IMP'),
    ('IND_SALISSURE',   'Indemnité de Salissure',          'GAIN_IMP', 'amount', 19, 'GAIN_IMP'),
    ('IND_RELEVE',      'Prime Relève/Rendement',           'GAIN_IMP', 'amount', 20, 'GAIN_IMP')
ON CONFLICT (code) DO NOTHING;

-- Table de correspondance lettre de grade → CatConv (optionnelle, pour référentiel)
CREATE TABLE IF NOT EXISTS core.cat_conv_grade (
    grade_code  CHAR(1) PRIMARY KEY,
    cat_conv_id SMALLINT NOT NULL REFERENCES core.collective_agreement_category (id)
);

-- ─── 1. Réaffecter les employés / bulletins des anciens ids META4 ─────────────
UPDATE hr.assignment
SET cat_conv_id = CASE cat_conv_id
    WHEN 0  THEN 4   -- défaut → Exécution D
    WHEN 1  THEN 5   -- ancien code E
    WHEN 2  THEN 4   -- AM → Exécution
    WHEN 3  THEN 4   -- TE → Exécution
    WHEN 5  THEN 6   -- CS → Exécution F
    WHEN 15 THEN 14
    WHEN 16 THEN 14
    WHEN 20 THEN 12  -- HC → cadre supérieur
    WHEN 21 THEN 14
    WHEN 22 THEN 14
    WHEN 23 THEN 14
    ELSE cat_conv_id
END
WHERE cat_conv_id IN (0, 1, 2, 3, 5, 15, 16, 20, 21, 22, 23);

UPDATE pay.payslip
SET cat_conv_id = CASE cat_conv_id
    WHEN 0  THEN 4
    WHEN 1  THEN 5
    WHEN 2  THEN 4
    WHEN 3  THEN 4
    WHEN 5  THEN 6
    WHEN 15 THEN 14
    WHEN 16 THEN 14
    WHEN 20 THEN 12
    WHEN 21 THEN 14
    WHEN 22 THEN 14
    WHEN 23 THEN 14
    ELSE cat_conv_id
END
WHERE cat_conv_id IN (0, 1, 2, 3, 5, 15, 16, 20, 21, 22, 23);

-- salary_grid / smc_grid si présents
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'core' AND table_name = 'salary_grid') THEN
        UPDATE core.salary_grid SET cat_conv_id = CASE cat_conv_id
            WHEN 0 THEN 4 WHEN 1 THEN 5 WHEN 2 THEN 4 WHEN 3 THEN 4 WHEN 5 THEN 6
            WHEN 15 THEN 14 WHEN 16 THEN 14 WHEN 20 THEN 12 WHEN 21 THEN 14 WHEN 22 THEN 14 WHEN 23 THEN 14
            ELSE cat_conv_id END
        WHERE cat_conv_id IN (0, 1, 2, 3, 5, 15, 16, 20, 21, 22, 23);
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'core' AND table_name = 'smc_grid') THEN
        UPDATE core.smc_grid SET cat_conv_id = CASE cat_conv_id
            WHEN 0 THEN 4 WHEN 1 THEN 5 WHEN 2 THEN 4 WHEN 3 THEN 4 WHEN 5 THEN 6
            WHEN 15 THEN 14 WHEN 16 THEN 14 WHEN 20 THEN 12 WHEN 21 THEN 14 WHEN 22 THEN 14 WHEN 23 THEN 14
            ELSE cat_conv_id END
        WHERE cat_conv_id IN (0, 1, 2, 3, 5, 15, 16, 20, 21, 22, 23);
    END IF;
END $$;

-- Supprimer indemnités existantes (rechargement complet)
DELETE FROM core.cat_conv_indemnity;

-- Supprimer grades puis catégories obsolètes (après réaffectation)
DELETE FROM core.cat_conv_grade;
DELETE FROM core.collective_agreement_category
WHERE id NOT BETWEEN 4 AND 14;

-- ─── 2. Catégories conventionnelles CatConv 4-14 ─────────────────────────────
INSERT INTO core.collective_agreement_category (id, code, label_fr) VALUES
    (4,  'D', 'Exécution'),
    (5,  'E', 'Exécution'),
    (6,  'F', 'Exécution'),
    (7,  'G', 'Maîtrise'),
    (8,  'I', 'Maîtrise'),
    (9,  'J', 'Maîtrise supérieure'),
    (10, 'L', 'cadre'),
    (11, 'N', 'cadre'),
    (12, 'Q', 'cadre supérieure'),
    (13, 'R', 'cadre directeur'),
    (14, 'S', 'cadre dirigeant')
ON CONFLICT (id) DO UPDATE SET
    code     = EXCLUDED.code,
    label_fr = EXCLUDED.label_fr;

-- Lettres de grade → CatConv
INSERT INTO core.cat_conv_grade (grade_code, cat_conv_id) VALUES
    ('D', 4), ('E', 5), ('F', 6),
    ('G', 7), ('H', 7),
    ('I', 8),
    ('J', 9), ('K', 9),
    ('L', 10), ('M', 11), ('N', 11),
    ('O', 12), ('P', 12), ('Q', 12),
    ('R', 13),
    ('S', 14), ('T', 14);

-- ─── 3. Matrice indemnités (grille officielle) ───────────────────────────────
-- Période ouverte à partir du 2024-01-01
DO $$
DECLARE
    p daterange := daterange('2024-01-01'::date, NULL::date);
BEGIN
    -- CatConv 4 — Exécution D
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, effective_period) VALUES
        (4, 'IND_LOGEMENT',  133000, p), (4, 'IND_TRANSPORT', 48000, p), (4, 'IND_EAU_ELEC', 11100, p),
        (4, 'IND_CONTRAINTE', 7000, p), (4, 'IND_SALISSURE', 7000, p), (4, 'IND_RELEVE', 28000, p);
    -- CatConv 5 — Exécution E
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, effective_period) VALUES
        (5, 'IND_LOGEMENT',  133000, p), (5, 'IND_TRANSPORT', 48000, p), (5, 'IND_EAU_ELEC', 11100, p),
        (5, 'IND_CONTRAINTE', 7000, p), (5, 'IND_SALISSURE', 7000, p), (5, 'IND_RELEVE', 28000, p);
    -- CatConv 6 — Exécution F
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, effective_period) VALUES
        (6, 'IND_LOGEMENT',  148000, p), (6, 'IND_TRANSPORT', 48000, p), (6, 'IND_EAU_ELEC', 11100, p),
        (6, 'IND_CONTRAINTE', 7000, p), (6, 'IND_SALISSURE', 7000, p), (6, 'IND_RELEVE', 28000, p);
    -- CatConv 7 — Maîtrise G/H
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, effective_period) VALUES
        (7, 'IND_LOGEMENT',  149250, p), (7, 'IND_TRANSPORT', 48000, p), (7, 'IND_EAU_ELEC', 13100, p),
        (7, 'IND_CONTRAINTE', 20000, p), (7, 'IND_SALISSURE', 7000, p), (7, 'IND_RELEVE', 28000, p);
    -- CatConv 8 — Maîtrise I
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, effective_period) VALUES
        (8, 'IND_LOGEMENT',  166500, p), (8, 'IND_TRANSPORT', 48000, p), (8, 'IND_EAU_ELEC', 13100, p),
        (8, 'IND_CONTRAINTE', 20000, p), (8, 'IND_SALISSURE', 7000, p), (8, 'IND_RELEVE', 28000, p);
    -- CatConv 9 — Maîtrise supérieure J/K
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, effective_period) VALUES
        (9, 'IND_LOGEMENT',  210000, p), (9, 'IND_TRANSPORT', 48000, p), (9, 'IND_EAU_ELEC', 15400, p),
        (9, 'IND_CONTRAINTE', 30000, p), (9, 'IND_SALISSURE', 8400, p), (9, 'IND_RELEVE', 28000, p);
    -- CatConv 10 — cadre L
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, pct, ref_echelon, effective_period) VALUES
        (10, 'IND_LOGEMENT', 259000, NULL, NULL, p),
        (10, 'IND_VEHICULE',  170000, NULL, NULL, p),
        (10, 'IND_FONCTION',  NULL, 10.0000, 1, p),
        (10, 'IND_EAU_ELEC',  21900, NULL, NULL, p),
        (10, 'IND_CONTRAINTE', 60000, NULL, NULL, p);
    -- CatConv 11 — cadre M/N
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, pct, ref_echelon, effective_period) VALUES
        (11, 'IND_LOGEMENT', 259000, NULL, NULL, p),
        (11, 'IND_VEHICULE',  170000, NULL, NULL, p),
        (11, 'IND_FONCTION',  NULL, 10.0000, 1, p),
        (11, 'IND_EAU_ELEC',  21900, NULL, NULL, p),
        (11, 'IND_CONTRAINTE', 60000, NULL, NULL, p);
    -- CatConv 12 — cadre supérieure O/P/Q
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, pct, ref_echelon, effective_period) VALUES
        (12, 'IND_LOGEMENT', 318000, NULL, NULL, p),
        (12, 'IND_VEHICULE',  200000, NULL, NULL, p),
        (12, 'IND_FONCTION',  NULL, 20.0000, 1, p),
        (12, 'IND_EAU_ELEC',  23700, NULL, NULL, p),
        (12, 'IND_CONTRAINTE', 80000, NULL, NULL, p);
    -- CatConv 13 — cadre directeur R
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, effective_period) VALUES
        (13, 'IND_LOGEMENT',    425000, p),
        (13, 'IND_VEHICULE',    300000, p),
        (13, 'IND_FONCTION',    350000, p),
        (13, 'IND_EAU_ELEC',     23700, p),
        (13, 'IND_REPRESENT',   250000, p),
        (13, 'IND_DOMESTICITE', 120000, p),
        (13, 'IND_RESPONSABIL', 200000, p);
    -- CatConv 14 — cadre dirigeant S/T
    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, effective_period) VALUES
        (14, 'IND_LOGEMENT',    1250000, p),
        (14, 'IND_VEHICULE',     600000, p),
        (14, 'IND_FONCTION',     500000, p),
        (14, 'IND_EAU_ELEC',      23900, p),
        (14, 'IND_REPRESENT',    400000, p),
        (14, 'IND_DOMESTICITE',  450000, p),
        (14, 'IND_RESPONSABIL',  300000, p);
END $$;

GRANT SELECT ON core.cat_conv_grade TO seeg_api_ro;
GRANT SELECT, INSERT, UPDATE, DELETE ON core.cat_conv_grade TO seeg_api;
