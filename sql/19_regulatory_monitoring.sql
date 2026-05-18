-- Migration: Veille Légale et Réglementaire
-- Description: Ajout des métadonnées de veille et du circuit de validation à la table legal_document.
--              Création de la table des commentaires réglementaires.

ALTER TABLE core.legal_document 
  ADD COLUMN IF NOT EXISTS type_document TEXT,
  ADD COLUMN IF NOT EXISTS organisme_emetteur TEXT,
  ADD COLUMN IF NOT EXISTS date_vigueur DATE,
  ADD COLUMN IF NOT EXISTS date_expiration DATE,
  ADD COLUMN IF NOT EXISTS id_remplace BIGINT REFERENCES core.legal_document(id),
  ADD COLUMN IF NOT EXISTS note_observation TEXT,
  ADD COLUMN IF NOT EXISTS note_configurateur TEXT,
  ADD COLUMN IF NOT EXISTS demande_integration_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS valide_par_1 TEXT,
  ADD COLUMN IF NOT EXISTS valide_at_1 TIMESTAMP,
  ADD COLUMN IF NOT EXISTS valide_par_2 TEXT,
  ADD COLUMN IF NOT EXISTS valide_at_2 TIMESTAMP;

CREATE TABLE IF NOT EXISTS core.regulatory_comment (
    id BIGSERIAL PRIMARY KEY,
    document_id BIGINT REFERENCES core.legal_document(id) ON DELETE CASCADE,
    author_id TEXT NOT NULL,
    author_name TEXT,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Mise à jour de la contrainte de statut
ALTER TABLE core.legal_document DROP CONSTRAINT IF EXISTS legal_document_status_check;
ALTER TABLE core.legal_document ADD CONSTRAINT legal_document_status_check 
    CHECK (status IN ('NOUVEAU', 'À vérifier', 'En attente', 'Validé', 'Archivé'));

-- Index pour la performance des recherches par document
CREATE INDEX IF NOT EXISTS idx_regulatory_comment_document ON core.regulatory_comment(document_id);
