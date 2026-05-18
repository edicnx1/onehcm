import React from 'react';

interface FicheSectionProps {
  title: string;
  fields: Record<string, string>;
  sectionNumber?: number;
}

export function FicheSection({
  title,
  fields,
  sectionNumber,
}: FicheSectionProps) {
  return (
    <div style={{ marginBottom: '2rem' }}>
      <div
        style={{
          background: '#173F7A',
          color: '#fff',
          padding: '0.5rem',
          textAlign: 'center',
          fontWeight: '700',
          fontSize: '0.8rem',
          marginBottom: '1.5rem',
        }}
      >
        {sectionNumber ? `${sectionNumber}. ` : ''}
        {title.toUpperCase()}
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '250px 1fr',
          rowGap: '1rem',
          fontSize: '0.75rem',
          color: '#1a2340',
          fontWeight: '600',
          paddingLeft: '1rem',
        }}
      >
        {Object.entries(fields).map(([label, value]) => (
          <React.Fragment key={label}>
            <span>{label} :</span>
            <span>{value}</span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
