import { Users, FileText, FolderSync } from 'lucide-react';
import type { KpiCard } from '../types/dashboard.types';

interface KpiCardProps {
  kpi: KpiCard;
}

export function KpiCard({ kpi }: KpiCardProps) {
  const getIcon = () => {
    if (kpi.label.includes('Employés')) return <Users size={14} />;
    if (kpi.label.includes('Mises à jour')) return <FileText size={14} />;
    if (kpi.label.includes('Fichiers')) return <FolderSync size={14} />;
    return <Users size={14} />;
  };

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e8edf5',
        borderRadius: '10px',
        padding: '1.2rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div
          style={{
            background: '#e0e7ff',
            padding: '0.3rem',
            borderRadius: '6px',
            color: '#4f46e5',
            display: 'flex',
          }}
        >
          {getIcon()}
        </div>
        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: '600',
            color: '#6b7a99',
          }}
        >
          {kpi.label}
        </span>
      </div>
      {kpi.value && (
        <div
          style={{
            fontSize: '1rem',
            fontWeight: '700',
            color: '#1a2340',
            marginTop: '0.5rem',
          }}
        >
          {kpi.value}
        </div>
      )}
      {kpi.variation && (
        <div
          style={{
            fontSize: '0.65rem',
            color: '#22c55e',
            fontWeight: '600',
          }}
        >
          {kpi.variation}
        </div>
      )}
    </div>
  );
}
