-- =============================================================================
-- 15_cat_conv_indemnity.sql — Matrice des indemnités par catégorie conventionnelle
-- =============================================================================

CREATE TABLE IF NOT EXISTS core.cat_conv_indemnity (
    id BIGSERIAL PRIMARY KEY,
    cat_conv_id SMALLINT NOT NULL REFERENCES core.collective_agreement_category,
    rubrique_code TEXT NOT NULL REFERENCES pay.rubrique,
    base_amount NUMERIC(14,2),
    pct NUMERIC(7,4),
    ref_echelon SMALLINT,
    effective_period DATERANGE NOT NULL DEFAULT daterange(CURRENT_DATE, NULL),
    EXCLUDE USING gist (cat_conv_id WITH =, rubrique_code WITH =, effective_period WITH &&),
    CHECK (base_amount IS NOT NULL OR (pct IS NOT NULL AND ref_echelon IS NOT NULL))
);

-- Insertion des rubriques d'indemnité si elles n'existent pas
INSERT INTO pay.rubrique(code, label_fr, classification, template, display_order, section)
VALUES
    ('IND_LOGEMENT', 'Indemnité de Logement', 'GAIN_IMP', 'amount', 10, 'GAIN_IMP'),
    ('IND_TRANSPORT', 'Indemnité de Transport', 'GAIN_IMP', 'amount', 11, 'GAIN_IMP'),
    ('IND_VEHICULE', 'Indemnité de Véhicule', 'GAIN_IMP', 'amount', 12, 'GAIN_IMP'),
    ('IND_FONCTION', 'Indemnité de Fonction', 'GAIN_IMP', 'amount', 13, 'GAIN_IMP'),
    ('IND_EAU_ELEC', 'Indemnité Eau & Electricité', 'GAIN_IMP', 'amount', 14, 'GAIN_IMP'),
    ('IND_REPRESENT', 'Indemnité de Représentation', 'GAIN_IMP', 'amount', 15, 'GAIN_IMP'),
    ('IND_DOMESTICITE', 'Indemnité de Domesticité', 'GAIN_IMP', 'amount', 16, 'GAIN_IMP'),
    ('IND_RESPONSABIL', 'Indemnité de Responsabilité', 'GAIN_IMP', 'amount', 17, 'GAIN_IMP'),
    ('IND_CONTRAINTE', 'Prime Contraintes d''activité', 'GAIN_IMP', 'amount', 18, 'GAIN_IMP'),
    ('IND_SALISSURE', 'Indemnité de Salissure', 'GAIN_IMP', 'amount', 19, 'GAIN_IMP'),
    ('IND_RELEVE', 'Prime Relève/Rendement', 'GAIN_IMP', 'amount', 20, 'GAIN_IMP'),
    ('IND_PERMANENCE', 'Indemnité de Permanence', 'GAIN_IMP', 'amount', 21, 'GAIN_IMP')
ON CONFLICT (code) DO NOTHING;

-- Grant permissions for read-only user
GRANT SELECT ON core.cat_conv_indemnity TO seeg_api_ro;
