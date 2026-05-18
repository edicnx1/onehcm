-- Réaffecte les affectations / bulletins hors plage CatConv 4-14
UPDATE hr.assignment
SET cat_conv_id = 4
WHERE cat_conv_id IS NULL OR cat_conv_id NOT BETWEEN 4 AND 14;

UPDATE pay.payslip
SET cat_conv_id = 4
WHERE cat_conv_id IS NULL OR cat_conv_id NOT BETWEEN 4 AND 14;
