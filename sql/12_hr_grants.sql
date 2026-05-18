-- Grants pour les tables HR (utilisés par les endpoints SIRH Module 4)
GRANT USAGE ON SCHEMA hr TO seeg_api, seeg_api_ro;

GRANT SELECT, INSERT, UPDATE, DELETE ON hr.person TO seeg_api;
GRANT SELECT ON hr.person TO seeg_api_ro;

GRANT SELECT, INSERT, UPDATE, DELETE ON hr.employee TO seeg_api;
GRANT SELECT ON hr.employee TO seeg_api_ro;

GRANT SELECT, INSERT, UPDATE, DELETE ON hr.assignment TO seeg_api;
GRANT SELECT ON hr.assignment TO seeg_api_ro;
GRANT USAGE, SELECT ON SEQUENCE hr.assignment_id_seq TO seeg_api;

GRANT SELECT, INSERT, UPDATE, DELETE ON hr.bank_account TO seeg_api;
GRANT SELECT ON hr.bank_account TO seeg_api_ro;
GRANT USAGE, SELECT ON SEQUENCE hr.bank_account_id_seq TO seeg_api;

-- Séquence dédiée pour les IDs des personnes créées via l'API
CREATE SEQUENCE IF NOT EXISTS hr.person_id_seq START WITH 100000 INCREMENT BY 1;
GRANT USAGE, SELECT ON SEQUENCE hr.person_id_seq TO seeg_api;
