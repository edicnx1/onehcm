import type { Activity } from '../types/dashboard.types';
import { MOCK_ACTIVITIES } from '../types/dashboard.types';

interface ActivitiesListProps {
  activities?: Activity[];
  title?: string;
  description?: string;
}

export function ActivitiesList({
  activities = MOCK_ACTIVITIES,
  title = 'Activités récentes',
  description = 'Dernières actions effectuées sur la plateforme.',
}: ActivitiesListProps) {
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
          fontSize: '1rem',
          fontWeight: '700',
          color: '#1a2340',
          margin: '0 0 0.25rem',
        }}
      >
        {title}
      </h2>
      <p
        style={{
          fontSize: '0.65rem',
          color: '#6b7a99',
          margin: '0 0 1.5rem',
        }}
      >
        {description}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        {activities.map((item, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.5rem 0',
              borderBottom:
                i === activities.length - 1 ? 'none' : '1px solid #f1f5f9',
            }}
          >
            <span
              style={{
                fontSize: '0.75rem',
                color: item.isBlue ? '#173F7A' : '#374660',
                fontWeight: '500',
              }}
            >
              {item.action}
            </span>
            <span
              style={{
                fontSize: '0.7rem',
                color: item.isBlue ? '#173F7A' : '#6b7a99',
                fontWeight: '600',
              }}
            >
              {item.time}
            </span>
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
          marginTop: '1rem',
        }}
      >
        Voir toutes les activités
      </button>
    </div>
  );
}
