-- =============================================================================
-- 05_perf_indexes.sql — additional indexes for the API hot paths.
-- Safe to apply to a populated database (uses IF NOT EXISTS).
-- =============================================================================

-- Required extension for trigram indexes (created up-front so the GIN ops
-- below resolve).
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Employee directory: fast ILIKE on family_name and full text search by matricule.
CREATE INDEX IF NOT EXISTS person_family_name_trgm
    ON hr.person USING gin (family_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS person_first_name_trgm
    ON hr.person USING gin (first_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS employee_matricule_trgm
    ON hr.employee USING gin (matricule gin_trgm_ops);

-- Active assignment lookup (used by every employee detail / list query)
CREATE INDEX IF NOT EXISTS assignment_active_idx
    ON hr.assignment (employee_id)
    WHERE upper_inf(effective_period);

-- Payslip lookup by (employee, pay_date) — the most frequent join.
CREATE INDEX IF NOT EXISTS payslip_employee_period_idx
    ON pay.payslip (employee_id, period_id);

-- Speed up the legacy_compat.v_payslip_pdf view (filter by section AND order).
CREATE INDEX IF NOT EXISTS payslip_line_payslip_section_idx
    ON pay.payslip_line (payslip_id, section, display_order);

-- Period lookup by year (used by /periods?year=…)
CREATE INDEX IF NOT EXISTS period_year_idx
    ON pay.period ((extract(year from pay_date)), pay_date);

ANALYZE hr.person, hr.employee, hr.assignment, pay.payslip, pay.payslip_line, pay.period;
