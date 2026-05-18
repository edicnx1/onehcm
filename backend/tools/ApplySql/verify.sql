SELECT 'categories' AS what, count(*)::text AS n FROM core.collective_agreement_category
UNION ALL
SELECT 'indemnities', count(*)::text FROM core.cat_conv_indemnity
UNION ALL
SELECT 'grades', count(*)::text FROM core.cat_conv_grade
UNION ALL
SELECT 'assign_orphan', count(*)::text FROM hr.assignment WHERE cat_conv_id IS NULL OR cat_conv_id NOT BETWEEN 4 AND 14;
