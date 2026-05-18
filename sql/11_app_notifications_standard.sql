-- =============================================
-- Migration: 11_app_notifications_standard.sql
-- Description: Table pour les notifications système (UI)
-- Version: 1.0.0
-- =============================================

-- Création de la table des notifications
CREATE TABLE IF NOT EXISTS core.app_notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL, -- Email ou UUID du portail
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'Info', -- Info, Warning, Error, Success
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_at TIMESTAMPTZ NULL,
    
    -- Métadonnées optionnelles (ex: lien vers l'objet concerné)
    link_url VARCHAR(500) NULL,
    entity_name VARCHAR(100) NULL,
    entity_id VARCHAR(100) NULL
);

-- Index pour la performance (recherche par utilisateur et statut de lecture)
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON core.app_notifications (user_id) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON core.app_notifications (created_at DESC);

-- Permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON core.app_notifications TO seeg;
GRANT USAGE, SELECT ON SEQUENCE core.app_notifications_id_seq TO seeg;

COMMENT ON TABLE core.app_notifications IS 'Stockage des notifications système pour affichage dans le dashboard utilisateur.';
