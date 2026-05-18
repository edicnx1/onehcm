-- Grant permissions for payroll items API usage
GRANT SELECT, INSERT, UPDATE, DELETE ON pay.rubrique TO seeg_api;
GRANT SELECT ON pay.rubrique TO seeg_api_ro;
