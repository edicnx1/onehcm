import type { ActeurProgress } from '../types/dashboard.types';
import { MOCK_ACTEURS_PROGRESS } from '../types/dashboard.types';

interface ActeursProgressListProps {
  acteurs?: ActeurProgress[];
}

export function ActeursProgressList({
  acteurs = MOCK_ACTEURS_PROGRESS,
}: ActeursProgressListProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
      }}
    >
      {acteurs.map((acteur, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            borderBottom:
              i === acteurs.length - 1 ? 'none' : '1px solid #f1f5f9',
            paddingBottom: i === acteurs.length - 1 ? 0 : '1.5rem',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: acteur.bg,
              color: acteur.color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: '700',
              fontSize: '0.85rem',
            }}
          >
            {acteur.badge}
          </div>
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontSize: '0.85rem',
                fontWeight: '700',
                color: '#1a2340',
                marginBottom: '0.5rem',
              }}
            >
              {acteur.label}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <div
                style={{
                  flex: 1,
                  height: '4px',
                  background: '#e2e8f0',
                  borderRadius: '2px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${acteur.progress}%`,
                    background: acteur.color,
                  }}
                ></div>
              </div>
              <span style={{ fontSize: '0.65rem', color: '#6b7a99' }}>
                {acteur.desc}
              </span>
            </div>
          </div>
          <div
            style={{
              background: acteur.statusBg || '#fef9c3',
              color: acteur.statusColor || '#a16207',
              padding: '0.3rem 0.8rem',
              borderRadius: '20px',
              fontSize: '0.7rem',
              fontWeight: '700',
              minWidth: '65px',
              textAlign: 'center',
            }}
          >
            {acteur.status}
          </div>
        </div>
      ))}
    </div>
  );
}
