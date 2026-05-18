-- =====================================================================
-- SEEG SIRH Expand Status Constraints for Absence & Overtime
-- =====================================================================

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

-- Re-apply constraints with expanded statuses
ALTER TABLE time_.overtime ADD CONSTRAINT overtime_status_check CHECK (status IN ('Nouvelle', 'En attente', 'EN_ATTENTE', 'EN_ATTENTE_RH', 'EN_ATTENTE_MANAGER', 'Validé RH', 'Refusé', 'Annulé'));
ALTER TABLE time_.absence ADD CONSTRAINT absence_status_check CHECK (status IN ('Nouvelle', 'En attente', 'EN_ATTENTE', 'EN_ATTENTE_RH', 'EN_ATTENTE_MANAGER', 'Validé RH', 'Refusé', 'Annulé'));
