import { MOCK_ALERTES } from '../types/dashboard.types';

interface AlertesListProps {
  alertes?: string[];
}

export function AlertesList({ alertes = MOCK_ALERTES }: AlertesListProps) {
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e8edf5',
        borderRadius: '10px',
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <h2
        style={{
          fontSize: '1.1rem',
          fontWeight: '700',
          color: '#1a2340',
          margin: '0 0 0.25rem',
        }}
      >
        Alertes & Conformités
      </h2>
      <p
        style={{
          fontSize: '0.65rem',
          color: '#6b7a99',
          margin: '0 0 1.5rem',
        }}
      >
        Dernières actions effectuées sur la plateforme.
      </p>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          justifyContent: 'space-between',
        }}
      >
        {alertes.map((alerte, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.6rem 0',
              borderBottom:
                i === alertes.length - 1 ? 'none' : '1px solid #f1f5f9',
            }}
          >
            <span
              style={{
                fontSize: '0.8rem',
                color: '#374660',
                fontWeight: '500',
              }}
            >
              {alerte}
            </span>
            <button
              style={{
                border: 'none',
                background: 'transparent',
                color: '#3b82f6',
                fontWeight: '600',
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}
            >
              Traiter
            </button>
          </div>
        ))}
      </div>

      <button
        style={{
          width: '100%',
          padding: '0.75rem',
          background: '#f1f5f9',
          border: 'none',
          borderRadius: '6px',
          color: '#374660',
          fontWeight: '600',
          fontSize: '0.75rem',
          cursor: 'pointer',
          marginTop: '1.5rem',
        }}
      >
        Voir toutes les alertes & Conformités
      </button>
    </div>
  );
}
