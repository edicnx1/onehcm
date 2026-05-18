import type { CalculResume } from '../types/calcul.types';

interface CalculResumeCardProps {
  resume: CalculResume;
}

export function CalculResumeCard({ resume }: CalculResumeCardProps) {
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
        Résumé financier
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Masse salariale calculée :</strong> {resume.masseSalariale}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Variation vs octobre 2025 :</strong>{' '}
          <span style={{ color: '#ef4444', fontWeight: '600' }}>
            {resume.variation} ({resume.variationMontant})
          </span>
        </div>
        <div style={{ fontSize: '0.75rem', color: '#1a2340' }}>
          <strong>Net à payer moyen :</strong> {resume.netMoyen}
        </div>
      </div>
    </div>
  );
}
