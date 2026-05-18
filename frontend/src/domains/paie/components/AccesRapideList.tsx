import { MOCK_ACCES_RAPIDE } from '../types/dashboard.types';

interface AccesRapideListProps {
  links?: string[];
}

export function AccesRapideList({
  links = MOCK_ACCES_RAPIDE,
}: AccesRapideListProps) {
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
          margin: '0 0 1.5rem',
        }}
      >
        Accès rapide
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {links.map((link, i) => (
          <div
            key={i}
            style={{
              padding: '1rem 0',
              borderBottom:
                i === links.length - 1 ? 'none' : '1px solid #f1f5f9',
              fontSize: '0.85rem',
              color: '#1a2340',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            {link}
          </div>
        ))}
      </div>
    </div>
  );
}
