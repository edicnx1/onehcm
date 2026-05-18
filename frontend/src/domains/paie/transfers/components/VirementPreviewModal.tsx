'use client';

import { FileX2, X } from 'lucide-react';

interface VirementPreviewModalProps {
  xmlContent: string;
  title: string;
  error?: string | null;
  onClose: () => void;
}

export function VirementPreviewModal({ xmlContent, title, error, onClose }: VirementPreviewModalProps) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          width: '90%',
          maxWidth: '900px',
          height: '85vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1rem 1.5rem',
            borderBottom: '1px solid #e8edf5',
            flexShrink: 0,
          }}
        >
          <h2 style={{ fontSize: '1rem', fontWeight: '700', color: '#1a2340', margin: 0 }}>
            {title}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              padding: '0.25rem',
              borderRadius: '4px',
            }}
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
        </div>
        {error ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', padding: '2rem' }}>
            <FileX2 size={40} color="#cbd5e1" strokeWidth={1.5} />
            <span style={{ fontSize: '0.9rem', fontWeight: '600', color: '#1a2340' }}>
              Prévisualisation indisponible
            </span>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', textAlign: 'center' }}>
              {error}
            </span>
          </div>
        ) : (
          <div style={{ flex: 1, overflow: 'auto', background: '#f8fafc' }}>
            <pre
              style={{
                margin: 0,
                padding: '1.5rem',
                fontFamily: '"Courier New", Courier, monospace',
                fontSize: '0.78rem',
                lineHeight: '1.7',
                color: '#1e293b',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all',
              }}
            >
              {xmlContent}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
