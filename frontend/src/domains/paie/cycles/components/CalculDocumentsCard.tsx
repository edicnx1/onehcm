import type { CalculDocuments } from '../types/calcul.types';

interface CalculDocumentsCardProps {
  documents: CalculDocuments;
}

export function CalculDocumentsCard({ documents }: CalculDocumentsCardProps) {
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e8edf5',
        borderRadius: '10px',
        padding: '1.5rem',
        marginBottom: '2rem',
        width: '50%',
      }}
    >
      <h2
        style={{
          fontSize: '1rem',
          fontWeight: '700',
          color: '#173F7A',
          margin: '0 0 1.5rem',
        }}
      >
        Documents générés
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Bulletins de paie :</strong> {documents.bulletins}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Fichier de virement des salaires :</strong>{' '}
          {documents.virement}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Rapport d&apos;anomalies et de contrôle :</strong>{' '}
          {documents.rapportAnomalies}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Grand livre comptable :</strong> {documents.grandLivre}
        </div>
      </div>
    </div>
  );
}
