-- Update constraints for core.external_file to support the new DSI workflow
ALTER TABLE core.external_file DROP CONSTRAINT IF EXISTS external_file_file_type_check;
ALTER TABLE core.external_file ADD CONSTRAINT external_file_file_type_check 
    CHECK (file_type = ANY (ARRAY['SINGA_EAU_ELEC'::text, 'ASSUR_AUTO'::text, 'SINGA'::text, 'ASSURANCE_AUTO'::text]));

ALTER TABLE core.external_file DROP CONSTRAINT IF EXISTS external_file_status_check;
ALTER TABLE core.external_file ADD CONSTRAINT external_file_status_check 
    CHECK (status = ANY (ARRAY['EN_ATTENTE'::text, 'TRANSMIS'::text, 'VALIDE'::text, 'DISPONIBLE'::text, 'TRANSFERE'::text, 'ARCHIVE'::text, 'INTEGRE'::text]));

-- Add columns for processing tracking if they don't exist
ALTER TABLE core.external_file ADD COLUMN IF NOT EXISTS processed_at timestamp with time zone;
ALTER TABLE core.external_file ADD COLUMN IF NOT EXISTS processed_by text;
