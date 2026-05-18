import { CheckCircle } from 'lucide-react';
import type { Jalon } from '../types/dashboard.types';
import { MOCK_JALONS } from '../types/dashboard.types';

interface JalonsTimelineProps {
  jalons?: Jalon[];
  title?: string;
}

export function JalonsTimeline({
  jalons = MOCK_JALONS,
  title = 'Jalons du cycle - Avril 2026',
}: JalonsTimelineProps) {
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
          color: '#1a2340',
          margin: '0 0 2rem',
        }}
      >
        {title}
      </h2>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          position: 'relative',
          padding: '0 2rem',
        }}
      >
        {/* Connecting lines */}
        <div
          style={{
            position: 'absolute',
            top: '20px',
            left: '6rem',
            right: '6rem',
            height: '2px',
            zIndex: 0,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{ height: '100%', width: '20%', background: '#22c55e' }}
          ></div>
          <div
            style={{ height: '100%', width: '20%', background: '#64748b' }}
          ></div>
          <div
            style={{ height: '100%', width: '20%', background: '#64748b' }}
          ></div>
          <div
            style={{ height: '100%', width: '20%', background: '#64748b' }}
          ></div>
        </div>

        {jalons.map((jalon, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.75rem',
              zIndex: 1,
              background: '#fff',
              padding: '0 1rem',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background:
                  jalon.status === 'done'
                    ? jalon.color
                    : jalon.status === 'active'
                      ? '#fff'
                      : '#e2e8f0',
                border:
                  jalon.status === 'active'
                    ? `2px solid ${jalon.color}`
                    : 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
              }}
            >
              {jalon.status === 'done' ? (
                <CheckCircle size={20} />
              ) : jalon.status === 'active' ? (
                <div
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    background: jalon.color,
                  }}
                ></div>
              ) : (
                <div
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: '#94a3b8',
                  }}
                ></div>
              )}
            </div>
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: '0.85rem',
                  fontWeight: '700',
                  color: jalon.color,
                }}
              >
                {jalon.label}
              </div>
              <div
                style={{
                  fontSize: '0.75rem',
                  color: '#6b7a99',
                  marginTop: '0.25rem',
                }}
              >
                {jalon.date}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
