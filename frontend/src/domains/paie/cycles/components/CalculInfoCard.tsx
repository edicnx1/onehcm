import { CheckCircle } from 'lucide-react';
import type { CalculInfo } from '../types/calcul.types';

interface CalculInfoCardProps {
  info: CalculInfo;
}

export function CalculInfoCard({ info }: CalculInfoCardProps) {
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e8edf5',
        borderRadius: '10px',
        padding: '1.5rem',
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
        Informations générales
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.75rem',
            color: '#1a2340',
            fontWeight: '600',
          }}
        >
          Statut :{' '}
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              color: '#22c55e',
              fontWeight: '700',
            }}
          >
            <CheckCircle size={14} /> {info.status}
          </span>
        </div>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Date et heure :</strong> {info.dateHeure}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Lancé par :</strong> {info.lancePar}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Durée du calcul :</strong> {info.duree}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Nombre d&apos;employés traités :</strong>{' '}
          {info.employesTraites} ( {info.pourcentage} )
        </div>
      </div>
    </div>
  );
}
