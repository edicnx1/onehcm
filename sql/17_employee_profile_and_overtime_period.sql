-- =====================================================================
-- SEEG SIRH - Profile & Overtime Periods
-- =====================================================================

-- 1. Person Table updates
ALTER TABLE hr.person ADD COLUMN IF NOT EXISTS emergency_contact TEXT;
ALTER TABLE hr.person ADD COLUMN IF NOT EXISTS profile_picture_url TEXT;

-- 2. Overtime Table updates
ALTER TABLE time_.overtime ADD COLUMN IF NOT EXISTS start_time TIME;
ALTER TABLE time_.overtime ADD COLUMN IF NOT EXISTS end_time TIME;

-- 3. Grants
-- (Grants are already managed at schema level but let's be safe if needed)
GRANT SELECT, UPDATE ON hr.person TO seeg_api;
GRANT SELECT, INSERT, UPDATE ON time_.overtime TO seeg_api;
