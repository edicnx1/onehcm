-- =====================================================================
-- SEEG SIRH Overtime Types & Status Alignments
-- =====================================================================

-- 1. Create Overtime Types Table
CREATE TABLE IF NOT EXISTS time_.overtime_types (
    code TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    rate_percent NUMERIC(5,2) NOT NULL
);

-- 2. Seed Overtime Types
INSERT INTO time_.overtime_types (code, label, rate_percent) VALUES
('SFR_AMT_NOR_OVERTIME_R1', 'H. supp. jour R1', 115),
('SFR_AMT_NOR_OVERTIME_R2', 'H. supp. jour R2', 135),
('SFR_AMT_SUN_OVERTIME_R1', 'H. supp. dimanche', 140),
('SFR_AMT_BAN_OVERTIME_R1', 'H. supp. jour férié', 225),
('SFR_AMT_NOR_N_OVERTIME_R1', 'H. supp. nuit normales', 160),
('SFR_AMT_SUN_N_OVERTIME_R1', 'H. supp. nuit dimanche', 225),
('SFR_AMT_BAN_N_OVERTIME_R1', 'H. supp. nuit j. férié', 325),
('CGA_MNT_MAJO_HRS_N_15', 'Majoration heures nuit', 15),
('CGA_MNT_MAJO_HRS_F_100', 'Majoration h. fêtes', 100),
('CGA_MNT_MAJO_HRS_F_115', 'Majoration h. nuit fêtes', 115)
ON CONFLICT (code) DO NOTHING;

GRANT SELECT ON time_.overtime_types TO seeg_api;
GRANT SELECT ON time_.overtime_types TO seeg_api_ro;

-- 3. Update Existing DB Statuses & Constraints (Idempotent approach)
DO $$
DECLARE
    chk_name text;
BEGIN
    -- Drop old constraints on time_.overtime
    FOR chk_name IN 
        SELECT conname FROM pg_constraint 
        WHERE conrelid = 'time_.overtime'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%status%'
    LOOP
        EXECUTE 'ALTER TABLE time_.overtime DROP CONSTRAINT IF EXISTS ' || chk_name;
    END LOOP;
    
    -- Drop old constraints on time_.absence
    FOR chk_name IN 
        SELECT conname FROM pg_constraint 
        WHERE conrelid = 'time_.absence'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%status%'
    LOOP
        EXECUTE 'ALTER TABLE time_.absence DROP CONSTRAINT IF EXISTS ' || chk_name;
    END LOOP;
END $$;

-- Update existing records to new statuses
UPDATE time_.overtime SET status = 'Nouvelle' WHERE status = 'DECLAREE';
UPDATE time_.overtime SET status = 'En attente' WHERE status IN ('EN_ATTENTE_EMPLOYE', 'CONFIRMEE', 'A_VALIDER_DEPASSEMENT', 'VALIDEE_CHEF');
UPDATE time_.overtime SET status = 'Validé RH' WHERE status IN ('TRANSMISE_RH', 'TRANSMISE_GP');

UPDATE time_.absence SET status = 'Nouvelle' WHERE status = 'EN_ATTENTE';
UPDATE time_.absence SET status = 'Validé RH' WHERE status = 'APPROUVE';
UPDATE time_.absence SET status = 'Refusé' WHERE status IN ('REJETE', 'ANNULE');

-- Re-apply constraints with new statuses
ALTER TABLE time_.overtime ADD CONSTRAINT overtime_status_check CHECK (status IN ('Nouvelle', 'En attente', 'Validé RH', 'Refusé'));
ALTER TABLE time_.absence ADD CONSTRAINT absence_status_check CHECK (status IN ('Nouvelle', 'En attente', 'Validé RH', 'Refusé'));
ALTER TABLE time_.overtime ALTER COLUMN status SET DEFAULT 'Nouvelle';
ALTER TABLE time_.absence ALTER COLUMN status SET DEFAULT 'Nouvelle';

-- Note: We do NOT add foreign key from time_.overtime(rate_code) to time_.overtime_types(code) 
-- because older seed records might have rate_code like 'HS125'. 
-- In a real DB, we would migrate those first or just leave it loosely coupled.
