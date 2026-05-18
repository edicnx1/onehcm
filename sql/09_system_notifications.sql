-- =============================================================================
-- 09_system_notifications.sql
-- Adds:
--   - core.system_notifications : table for in-app user notifications
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS core;

CREATE TABLE IF NOT EXISTS core.system_notifications (
    id              BIGSERIAL PRIMARY KEY,
    user_id         TEXT NOT NULL,
    title           TEXT NOT NULL,
    message         TEXT NOT NULL,
    is_read         BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    read_at         TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS system_notifications_user_id_idx ON core.system_notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS system_notifications_unread_idx ON core.system_notifications (user_id) WHERE is_read = false;

GRANT SELECT, INSERT, UPDATE ON core.system_notifications TO seeg_app_rw;
GRANT USAGE, SELECT ON SEQUENCE core.system_notifications_id_seq TO seeg_app_rw;
GRANT SELECT ON core.system_notifications TO seeg_app_ro;
