-- =============================================================================
-- 21_salary_grid_from_assignments.sql
-- Alimente core.salary_grid depuis les affectations actives (échelons réels)
-- et garantit l'échelon 1 pour le calcul des indemnités fonction en %.
-- =============================================================================

DELETE FROM core.salary_grid;

INSERT INTO core.salary_grid (csp_code, echelon, cat_conv_id, base_salary, effective_period)
SELECT DISTINCT ON (a.cat_conv_id, COALESCE(a.echelon, 1))
    COALESCE(NULLIF(TRIM(a.csp_code), ''), 'E'),
    COALESCE(a.echelon, 1),
    a.cat_conv_id,
    a.base_salary,
    daterange('2024-01-01'::date, NULL::date)
FROM hr.assignment a
WHERE a.cat_conv_id BETWEEN 4 AND 14
  AND a.base_salary > 0
  AND upper_inf(a.effective_period)
ORDER BY a.cat_conv_id, COALESCE(a.echelon, 1), a.base_salary DESC;

-- Échelon 1 de repli pour CatConv cadres (IND_FONCTION % du 1er échelon)
INSERT INTO core.salary_grid (csp_code, echelon, cat_conv_id, base_salary, effective_period)
SELECT
    'E',
    1,
    c.id,
    COALESCE(
        (SELECT sg.base_salary FROM core.salary_grid sg
         WHERE sg.cat_conv_id = c.id AND sg.echelon = 1 AND upper_inf(sg.effective_period)
         LIMIT 1),
        (SELECT MIN(sg.base_salary) FROM core.salary_grid sg
         WHERE sg.cat_conv_id = c.id AND upper_inf(sg.effective_period))
    ),
    daterange('2024-01-01'::date, NULL::date)
FROM core.collective_agreement_category c
WHERE c.id BETWEEN 10 AND 14
ON CONFLICT DO NOTHING;

GRANT SELECT ON core.salary_grid TO seeg_api_ro;
