-- =============================================================================
-- 04_legacy_compat_views.sql — bulletin-shaped views for the frontend.
--
-- v_payslip_pdf      : header info + ready-to-render line table per payslip.
-- v_payslip_section  : aggregates per section (gain, retenue, recap, …)
-- v_payslip_summary  : one row per payslip with totals (list views)
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS legacy_compat;

-- ---------- per-line, bulletin-ordered (excludes empty INFO rows) ------------
CREATE OR REPLACE VIEW legacy_compat.v_payslip_pdf AS
SELECT
    ps.id                         AS payslip_id,
    ps.employee_id,
    ps.matricule,
    ps.full_name,
    pe.id                         AS period_id,
    pe.label                      AS period_label,
    pe.period_start,
    pe.period_end,
    pe.pay_date,
    ps.college,
    ps.cat_conv_id,
    ps.echelon,
    ps.work_unit_code,
    ps.direction_code,
    ps.service_code,
    ps.fiscal_parts,
    ps.total_brut,
    ps.net_imposable,
    ps.net_a_payer,
    ps.total_nimp,
    pl.section,
    pl.display_order,
    pl.rubrique_code,
    r.label_fr                    AS rubrique_label,
    pl.base,
    pl.rate,
    pl.quantity,
    pl.amount,
    pl.sign,
    pl.slice_kind
FROM pay.payslip ps
JOIN pay.period  pe ON pe.id = ps.period_id
JOIN pay.payslip_line pl ON pl.payslip_id = ps.id
JOIN pay.rubrique r  ON r.code = pl.rubrique_code
WHERE r.print_on_payslip = TRUE
  AND (pl.amount <> 0 OR pl.base IS NOT NULL OR pl.rate IS NOT NULL);

COMMENT ON VIEW legacy_compat.v_payslip_pdf IS
    'Display-ready payslip lines, ordered exactly like the legacy PDF bulletin. '
    'Sections: GAIN_IMP, GAIN_NIMP, COT_SAL, IRPP, RET, COT_PATR, RECAP.';

-- ---------- per-section subtotals (useful for the summary panel) -------------
CREATE OR REPLACE VIEW legacy_compat.v_payslip_section AS
SELECT
    pl.payslip_id,
    pl.section,
    SUM(pl.amount * pl.sign)::numeric(20,2) AS subtotal,
    COUNT(*)                                AS line_count
FROM pay.payslip_line pl
JOIN pay.rubrique r ON r.code = pl.rubrique_code
WHERE r.print_on_payslip = TRUE
  AND pl.amount <> 0
GROUP BY pl.payslip_id, pl.section;

-- ---------- list-view summary (employee + period + key totals) ---------------
CREATE OR REPLACE VIEW legacy_compat.v_payslip_summary AS
SELECT
    ps.id              AS payslip_id,
    ps.employee_id,
    ps.matricule,
    ps.full_name,
    pe.id              AS period_id,
    pe.label           AS period_label,
    pe.pay_date,
    pe.period_start,
    pe.period_end,
    ps.work_unit_code,
    ps.direction_code,
    ps.total_brut,
    ps.net_imposable,
    ps.net_a_payer,
    ps.status,
    ps.calculated_at,
    EXISTS (SELECT 1 FROM pay.payslip_document d WHERE d.payslip_id = ps.id) AS has_document
FROM pay.payslip ps
JOIN pay.period  pe ON pe.id = ps.period_id;

GRANT SELECT ON legacy_compat.v_payslip_pdf,
                legacy_compat.v_payslip_section,
                legacy_compat.v_payslip_summary
    TO seeg_app_ro, seeg_app_rw, seeg_reporter;
