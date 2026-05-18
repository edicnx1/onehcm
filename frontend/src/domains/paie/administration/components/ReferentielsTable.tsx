'use client';

import { useState } from 'react';
import { Eye, Pencil, MoreHorizontal, Trash2 } from 'lucide-react';
import type { ContributionRate } from '../types/referentiels.types';
import { partyLabel } from '../types/referentiels.types';

interface ReferentielsTableProps {
  items: ContributionRate[];
  isLoading?: boolean;
  onView: (item: ContributionRate) => void;
  onEdit: (item: ContributionRate) => void;
  onDelete: (id: number) => void;
}

/* ── Toggle statut ────────────────────────────────────────────── */
function StatusToggle({ active }: { active: boolean }) {
  return (
    <div style={{
      width: '36px', height: '20px',
      background: active ? '#22c55e' : '#cbd5e1',
      borderRadius: '10px', position: 'relative',
    }}>
      <span style={{
        width: '14px', height: '14px', background: '#fff', borderRadius: '50%',
        position: 'absolute', top: '3px', left: active ? '19px' : '3px',
        transition: 'left 0.2s', display: 'block',
      }} />
    </div>
  );
}

/* ── Skeleton row ─────────────────────────────────────────────── */
function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 7 }).map((_, i) => (
        <td key={i} style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ height: '12px', background: '#e2e8f0', borderRadius: '4px', width: i === 1 ? '60%' : '80%' }} />
        </td>
      ))}
    </tr>
  );
}

/* ── Menu 3-points par ligne ──────────────────────────────────── */
function RowMenu({ onView, onEdit, onDelete }: {
  onView: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);

  const actions = [
    { icon: <Eye size={13} />, label: 'Consulter la fiche', onClick: onView, color: '#374660' },
    { icon: <Pencil size={13} />, label: 'Modifier', onClick: onEdit, color: '#374660' },
    { icon: <Trash2 size={13} />, label: 'Supprimer', onClick: onDelete, color: '#ef4444' },
  ];

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem 0.5rem', borderRadius: '4px', color: '#6b7a99' }}
      >
        <MoreHorizontal size={16} />
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div style={{
            position: 'absolute', right: 0, top: '100%', zIndex: 50,
            background: '#fff', borderRadius: '10px', border: '1px solid #e8edf5',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)', minWidth: '180px', overflow: 'hidden',
          }}>
            {actions.map((a) => (
              <button
                key={a.label}
                onClick={() => { a.onClick(); setOpen(false); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%',
                  padding: '0.65rem 1rem', background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: '0.8rem', color: a.color, textAlign: 'left',
                  borderBottom: a.label === 'Modifier' ? '1px solid #f1f5f9' : 'none',
                }}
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

/* ── Table principale ─────────────────────────────────────────── */
const thStyle: React.CSSProperties = {
  fontSize: '0.72rem', fontWeight: '700', color: '#fff', background: '#1a3a6b',
  padding: '0.9rem 1rem', whiteSpace: 'nowrap', textAlign: 'left',
  borderRight: '1px solid #2a4a7b',
};

export function ReferentielsTable({ items, isLoading, onView, onEdit, onDelete }: ReferentielsTableProps) {
  const fmtDate = (d?: string) =>
    d ? new Date(d).toLocaleDateString('fr-FR') : '—';

  const fmtPct = (n?: number) =>
    n != null && n > 0 ? `${n} %` : '—';

  const fmtAmount = (n?: number) =>
    n != null && n > 0 ? `${n.toLocaleString('fr-FR')} FCFA` : '—';

  return (
    <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e8edf5' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
        <thead>
          <tr>
            <th style={thStyle}>Code</th>
            <th style={thStyle}>Libellé</th>
            <th style={thStyle}>Type</th>
            <th style={thStyle}>Taux</th>
            <th style={thStyle}>Plafond mensuel</th>
            <th style={thStyle}>En vigueur depuis</th>
            <th style={{ ...thStyle, borderRight: 'none' }}>Statut</th>
            <th style={{ ...thStyle, borderRight: 'none', textAlign: 'center' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
            : items.length === 0
              ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#9aaccc', fontSize: '0.8rem' }}>
                    Aucun référentiel légal trouvé.
                  </td>
                </tr>
              )
              : items.map((item) => (
                <tr
                  key={item.code}
                  style={{ background: '#fff', cursor: 'pointer' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                >
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', fontWeight: '600', color: '#1a3a6b' }}>
                    {item.code}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#1a2340', fontWeight: '500', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.labelFr}>
                    {item.labelFr}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.75rem', color: '#374660' }}>
                    {partyLabel(item.party)}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#1a3a6b', fontWeight: '600' }}>
                    {fmtPct(item.ratePct)}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.75rem', color: '#374660' }}>
                    {fmtAmount(item.capAmount)}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.75rem', color: '#374660' }}>
                    {fmtDate(item.effectiveFrom)}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
                    <StatusToggle active={item.isActive !== false} />
                  </td>
                  <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', textAlign: 'center' }}>
                    <RowMenu
                      onView={() => onView(item)}
                      onEdit={() => onEdit(item)}
                      onDelete={() => onDelete(item.id ?? 0)}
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
