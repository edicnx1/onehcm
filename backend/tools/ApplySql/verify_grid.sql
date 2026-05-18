SELECT 'salary_grid_rows' AS what, count(*)::text AS n FROM core.salary_grid
UNION ALL
SELECT 'salary_grid_catconv_10_ech1', count(*)::text FROM core.salary_grid WHERE cat_conv_id = 10 AND echelon = 1;
