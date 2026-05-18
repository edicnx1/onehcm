-- 18_employee_extended_fields.sql
-- Ajout des champs manquants pour le formulaire 6 onglets de création d'employé

-- Onglet 2 : Coordonnées étendues
ALTER TABLE hr.person ADD COLUMN IF NOT EXISTS phone_landline  text;       -- Téléphone fixe
ALTER TABLE hr.person ADD COLUMN IF NOT EXISTS personal_email  text;       -- Email personnel

-- Onglet 4 : Paie & Admin
ALTER TABLE hr.person   ADD COLUMN IF NOT EXISTS ifu_number    text;       -- N° IFU
ALTER TABLE hr.employee ADD COLUMN IF NOT EXISTS cnss_employer text;       -- N° CNSS employeur
