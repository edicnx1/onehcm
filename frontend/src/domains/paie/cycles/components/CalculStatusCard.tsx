import { AlertTriangle, CheckCircle } from 'lucide-react';
import type { CalculStatus } from '../types/calcul-page.types';

interface CalculStatusCardProps {
  status: CalculStatus;
}

export function CalculStatusCard({ status }: CalculStatusCardProps) {
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e8edf5',
        borderRadius: '10px',
        padding: '1.5rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <h2
          style={{
            fontSize: '1rem',
            fontWeight: '700',
            color: '#1a2340',
            margin: 0,
          }}
        >
          Statut paie actuelle
        </h2>
        <span
          style={{
            fontSize: '0.75rem',
            color: '#3b82f6',
            fontWeight: '600',
          }}
        >
          Novembre 2025
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: '#eab308' }}>💰</span>
          <span style={{ fontSize: '0.85rem', color: '#1a2340' }}>
            <strong>Masse salariale</strong> : 1 200 000 000 FCFA{' '}
            <span style={{ color: '#6b7a99' }}>(pour 4 500 employés)</span>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: '#3b82f6' }}>👥</span>
          <span style={{ fontSize: '0.85rem', color: '#1a2340' }}>
            <strong>Nombre d&apos;employés concernés</strong> : 4 487 / 4 500
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: '#ef4444' }}>⏱️</span>
          <span style={{ fontSize: '0.85rem', color: '#1a2340' }}>
            <strong>Dernier calcul effectué</strong> : 23/11/2025 à 14 : 30
          </span>
        </div>

        {status === 'incomplete' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginTop: '0.5rem',
            }}
          >
            <AlertTriangle size={16} color="#ef4444" />
            <span
              style={{
                fontSize: '0.85rem',
                color: '#ef4444',
                fontWeight: '600',
              }}
            >
              Statut global : Données incomplètes
            </span>
          </div>
        )}
        {status !== 'incomplete' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginTop: '0.5rem',
            }}
          >
            <CheckCircle size={16} color="#22c55e" />
            <span
              style={{
                fontSize: '0.85rem',
                color: '#22c55e',
                fontWeight: '600',
              }}
            >
              Statut global :{' '}
              {status === 'success' ? 'Calcul terminé' : 'Prêt à calculer'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
