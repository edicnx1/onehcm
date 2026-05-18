-- =====================================================================
-- SEEG SIRH Conversational Comments
-- =====================================================================

-- 1. Create Time Comment Table
CREATE TABLE IF NOT EXISTS time_.time_comment (
    id              BIGSERIAL PRIMARY KEY,
    parent_type     TEXT NOT NULL CHECK (parent_type IN ('OVERTIME', 'ABSENCE')),
    parent_id       BIGINT NOT NULL,
    author_id       BIGINT NOT NULL REFERENCES hr.employee(id),
    content         TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Indexes for performance
CREATE INDEX IF NOT EXISTS time_comment_parent_idx ON time_.time_comment (parent_type, parent_id);

-- 3. Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON time_.time_comment TO seeg_api;
GRANT SELECT ON time_.time_comment TO seeg_api_ro;
GRANT USAGE, SELECT ON SEQUENCE time_.time_comment_id_seq TO seeg_api;

-- 4. Initial Migration of existing comments (Optional/Best Effort)
-- We keep existing columns in main tables for now to avoid breaking UI, 
-- but new comments will go here.
