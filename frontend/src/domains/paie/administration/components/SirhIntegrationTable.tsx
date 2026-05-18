'use client';

import { useState } from 'react';
import { Download, CheckCircle, Eye, MoreHorizontal } from 'lucide-react';
import type { ExternalFile } from '../types/integration.types';
import { getFileStatusStyle, normalizeFileStatus } from '../types/integration.types';

interface SirhIntegrationTableProps {
  activeTab: string;
  files: ExternalFile[];
  loading?: boolean;
  onConsult: (id: number) => void;
  onValidate: (id: number) => void;
  onDownload: (id: number) => void;
}

function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 5 }).map((_, i) => (
        <td key={i} style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ height: '12px', background: '#e2e8f0', borderRadius: '4px', width: i === 0 ? '70%' : '50%' }} />
        </td>
      ))}
    </tr>
  );
}

/* Actions SIRH : Consulter, Intégrer, Télécharger */
function RowMenu({ onConsult, onValidate, onDownload }: {
  onConsult: () => void;
  onValidate: () => void;
  onDownload: () => void;
}) {
  const [open, setOpen] = useState(false);

  const actions = [
    { icon: <Eye size={13} />,          label: 'Consulter',   fn: onConsult,   color: '#374660' },
    { icon: <CheckCircle size={13} />,  label: 'Intégrer',    fn: onValidate,  color: '#166534' },
    { icon: <Download size={13} />,     label: 'Télécharger', fn: onDownload,  color: '#374660' },
  ];

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem 0.5rem', color: '#6b7a99' }}
      >
        <MoreHorizontal size={16} />
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'absolute', right: 0, top: '100%', zIndex: 50, background: '#fff', borderRadius: '10px', border: '1px solid #e8edf5', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', minWidth: '160px', overflow: 'hidden' }}>
            {actions.map((a, i) => (
              <button
                key={a.label}
                onClick={() => { a.fn(); setOpen(false); }}
                style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.65rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: a.color, textAlign: 'left', borderBottom: i < actions.length - 1 ? '1px solid #f8fafc' : 'none' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
              >
                {a.icon} {a.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  fontSize: '0.72rem', fontWeight: '700', color: '#fff', background: '#1a3a6b',
  padding: '0.9rem 1rem', whiteSpace: 'nowrap', textAlign: 'left',
};

export function SirhIntegrationTable({ files, loading, onConsult, onValidate, onDownload }: SirhIntegrationTableProps) {
  const fmtSize = (s?: number | string) => {
    if (!s) return '—';
    const n = typeof s === 'string' ? parseFloat(s) : s;
    if (isNaN(n)) return String(s);
    return `${(n / 1024).toFixed(2)} Ko`;
  };

  return (
    <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e8edf5' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
        <thead>
          <tr>
            <th style={{ ...thStyle, width: '40%' }}>Fichiers</th>
            <th style={thStyle}>Transmis le</th>
            <th style={thStyle}>Taille</th>
            <th style={thStyle}>Statut</th>
            <th style={{ ...thStyle, textAlign: 'center' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            : files.length === 0
              ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: '#9aaccc', fontSize: '0.8rem' }}>
                    Aucun fichier transmis pour cette période.
                  </td>
                </tr>
              )
              : files.map((file) => {
                const status = normalizeFileStatus(file.status);
                const date = file.uploadedAt ?? file.receivedAt ?? file.createdAt;
                const sizeValue = file.sizeBytes ?? file.size;
                return (
                  <tr
                    key={file.id}
                    style={{ background: '#fff' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                  >
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.8rem', fontWeight: '500', color: '#374660' }}>
                      {file.filename ?? file.name ?? '—'}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#6b7a99' }}>
                      {date ? new Date(date).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#6b7a99' }}>
                      {fmtSize(sizeValue)}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
                      <span style={{ display: 'inline-block', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.7rem', fontWeight: '500', ...getFileStatusStyle(status) }}>
                        {status}
                      </span>
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', textAlign: 'center' }}>
                      <RowMenu
                        onConsult={() => onConsult(file.id)}
                        onValidate={() => onValidate(file.id)}
                        onDownload={() => onDownload(file.id)}
                      />
                    </td>
                  </tr>
                );
              })
          }
        </tbody>
      </table>
    </div>
  );
}
