import { CheckCircle, Eye } from 'lucide-react';
import Link from 'next/link';
import type { CalculHistory } from '../types/calcul-page.types';

interface CalculHistoryCardProps {
  history: CalculHistory;
}

export function CalculHistoryCard({ history }: CalculHistoryCardProps) {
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
          marginBottom: '1rem',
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
          Historique des calculs
        </h2>
        <button
          style={{
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            color: '#6b7a99',
          }}
        >
          <Eye size={16} />
        </button>
      </div>

      <div
        style={{
          background: '#f8fafc',
          padding: '1rem',
          borderRadius: '8px',
          border: '1px solid #f1f5f9',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: '0.5rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.75rem',
              fontWeight: '700',
              color: '#22c55e',
            }}
          >
            <CheckCircle size={14} /> {history.status}
          </div>
          <span style={{ fontSize: '0.7rem', color: '#6b7a99' }}>
            {history.date}
          </span>
        </div>
        <div
          style={{
            fontSize: '0.75rem',
            color: '#374660',
            marginBottom: '0.25rem',
          }}
        >
          {history.par}
        </div>
        <div
          style={{
            fontSize: '0.75rem',
            color: '#374660',
            marginBottom: '0.25rem',
          }}
        >
          Employés traités : {history.employesTraites}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#374660' }}>
          Anomalies détectées : {history.anomalies}
        </div>
        <div style={{ marginTop: '1rem', textAlign: 'right' }}>
          <Link
            href="/dashboard/calcul/detail"
            style={{
              fontSize: '0.75rem',
              color: '#173F7A',
              fontWeight: '600',
              textDecoration: 'none',
            }}
          >
            Voir le détail &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
