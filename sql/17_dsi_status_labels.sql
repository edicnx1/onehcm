-- 17_dsi_status_labels.sql
-- Renomme les statuts de core.external_file en labels lisibles
-- EN_ATTENTE → En attente, TRANSMIS → Transmis, VALIDE → Validé, ARCHIVE → Archivé, etc.

-- 1. Supprimer la contrainte CHECK existante AVANT de modifier les données
ALTER TABLE core.external_file DROP CONSTRAINT IF EXISTS external_file_status_check;

-- 2. Mettre à jour les données existantes
UPDATE core.external_file SET status = 'En attente'  WHERE status = 'EN_ATTENTE';
UPDATE core.external_file SET status = 'Transmis'    WHERE status = 'TRANSMIS';
UPDATE core.external_file SET status = 'Validé'      WHERE status = 'VALIDE';
UPDATE core.external_file SET status = 'Archivé'     WHERE status = 'ARCHIVE';
UPDATE core.external_file SET status = 'Disponible'  WHERE status = 'DISPONIBLE';
UPDATE core.external_file SET status = 'Transféré'   WHERE status = 'TRANSFERE';
UPDATE core.external_file SET status = 'Intégré'     WHERE status = 'INTEGRE';

-- 3. Recréer la contrainte avec les nouveaux labels
ALTER TABLE core.external_file ADD CONSTRAINT external_file_status_check
    CHECK (status = ANY (ARRAY[
        'En attente',
        'Transmis',
        'Validé',
        'Archivé',
        'Disponible',
        'Transféré',
        'Intégré'
    ]));
