'use client';

import { useState } from 'react';
import { Archive, Download, Eye, MoreHorizontal, Pencil, Users } from 'lucide-react';
import type { LegalDoc } from '../types/veille.types';
import { getDocStatusStyle } from '../types/veille.types';

/* ── Mini progression (3 cercles dans la table) ──────────────── */
function MiniProgression({ status }: { status: string }) {
  const isDone = ['Validé', 'Archivé'].includes(status);
  const isInProgress = ['En cours', 'En attente'].includes(status);
  const s2 = isDone || isInProgress;
  const s3 = isDone;

  const Circle = ({ filled, active }: { filled: boolean; active: boolean }) => (
    <div style={{
      width: '20px', height: '20px', borderRadius: '50%', flexShrink: 0,
      background: filled ? '#22c55e' : active ? '#fff' : '#e2e8f0',
      border: filled ? 'none' : active ? '2px solid #f97316' : '2px solid #e2e8f0',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {filled && <span style={{ color: '#fff', fontSize: '10px' }}>✓</span>}
      {!filled && active && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f97316' }} />}
    </div>
  );
  const Line = ({ filled }: { filled: boolean }) => (
    <div style={{ flex: 1, height: '2px', background: filled ? '#22c55e' : '#e2e8f0', margin: '0 2px' }} />
  );

  return (
    <div style={{ display: 'flex', alignItems: 'center', minWidth: '90px' }}>
      <Circle filled={true} active={false} />
      <Line filled={s2} />
      <Circle filled={s2 && !isInProgress} active={isInProgress} />
      <Line filled={s3} />
      <Circle filled={s3} active={false} />
    </div>
  );
}

/* ── Skeleton ─────────────────────────────────────────────────── */
function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 6 }).map((_, i) => (
        <td key={i} style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ height: '12px', background: '#e2e8f0', borderRadius: '4px', width: i === 0 ? '55%' : '80%' }} />
        </td>
      ))}
    </tr>
  );
}

/* ── Menu ⋯ ─────────────────────────────────────────────────── */
function RowMenu({ onView, onEdit, onDownload, onIntegrate, onArchive }: {
  onView: () => void; onEdit: () => void; onDownload: () => void;
  onIntegrate: () => void; onArchive: () => void;
}) {
  const [open, setOpen] = useState(false);
  const actions = [
    { icon: <Eye size={13} />,      label: 'Consulter',            fn: onView,      red: false },
    { icon: <Pencil size={13} />,   label: 'Modifier',             fn: onEdit,      red: false },
    { icon: <Users size={13} />,    label: "Demande d'intégration", fn: onIntegrate, red: false },
    { icon: <Download size={13} />, label: 'Télécharger',          fn: onDownload,  red: false },
    { icon: <Archive size={13} />,  label: 'Archiver',             fn: onArchive,   red: true  },
  ];
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem 0.5rem', color: '#6b7a99' }}>
        <MoreHorizontal size={16} />
      </button>
      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'absolute', right: 0, top: '100%', zIndex: 50, background: '#fff', borderRadius: '10px', border: '1px solid #e8edf5', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', minWidth: '190px', overflow: 'hidden' }}>
            {actions.map((a, i) => (
              <button key={a.label} onClick={() => { a.fn(); setOpen(false); }}
                style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.65rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: a.red ? '#ef4444' : '#374660', textAlign: 'left', borderBottom: i < actions.length - 1 ? '1px solid #f8fafc' : 'none' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = a.red ? '#fef2f2' : '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}>
                {a.icon} {a.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ── Table ────────────────────────────────────────────────────── */
interface VeilleTableProps {
  docs: LegalDoc[];
  isLoading?: boolean;
  onView: (doc: LegalDoc) => void;
  onEdit: (doc: LegalDoc) => void;
  onDownload: (id: number, titre: string) => void;
  onIntegrate?: (doc: LegalDoc) => void;
  onArchive?: (doc: LegalDoc) => void;
}

const thStyle: React.CSSProperties = {
  fontSize: '0.72rem', fontWeight: '700', color: '#fff', background: '#1a3a6b',
  padding: '0.9rem 1rem', whiteSpace: 'nowrap', textAlign: 'left',
  borderRight: '1px solid #2a4a7b',
};

export function VeilleTable({ docs, isLoading, onView, onEdit, onDownload, onIntegrate, onArchive }: VeilleTableProps) {
  return (
    <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e8edf5' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
        <thead>
          <tr>
            <th style={thStyle}>Document</th>
            <th style={thStyle}>Type</th>
            <th style={thStyle}>Organisme</th>
            <th style={thStyle}>Progression</th>
            <th style={{ ...thStyle }}>Statut</th>
            <th style={{ ...thStyle, borderRight: 'none', textAlign: 'center' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
            : docs.length === 0
              ? <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#9aaccc', fontSize: '0.8rem' }}>Aucun document légal trouvé.</td></tr>
              : docs.map((doc) => (
                <tr key={doc.id} style={{ background: '#fff', cursor: 'pointer' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                  onClick={() => onView(doc)}>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: '600', color: '#1a3a6b' }}>{doc.referenceCode ?? String(doc.id)}</div>
                    {doc.titre && <div style={{ fontSize: '0.72rem', color: '#6b7a99', marginTop: '0.1rem' }}>{doc.titre}</div>}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#374660' }}>{doc.type ?? '—'}</td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#374660' }}>{doc.organisme ?? '—'}</td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }} onClick={(e) => e.stopPropagation()}>
                    <MiniProgression status={doc.status ?? ''} />
                  </td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ display: 'inline-block', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.7rem', fontWeight: '700', ...getDocStatusStyle(doc.status ?? '') }}>
                      {doc.status ?? '—'}
                    </span>
                  </td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                    <RowMenu
                      onView={() => onView(doc)} onEdit={() => onEdit(doc)}
                      onDownload={() => onDownload(doc.id, doc.titre)}
                      onIntegrate={() => onIntegrate?.(doc)} onArchive={() => onArchive?.(doc)}
                    />
                  </td>
                </tr>
              ))
          }
        </tbody>
      </table>
    </div>
  );
}
