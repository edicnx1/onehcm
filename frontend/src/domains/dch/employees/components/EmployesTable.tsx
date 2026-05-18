'use client';

import { Eye, FileDown, MoreHorizontal, Pencil, ToggleLeft, UserCheck } from 'lucide-react';
import { useState } from 'react';
import type { Employee } from '../types/employes.types';
import { getAgenceLabel, getStatusStyle } from '../types/employes.types';

interface EmployesTableProps {
  employees: Employee[];
  agenceMap?: Map<number, string>;
  isLoading?: boolean;
  isAdminSirh?: boolean;
  onView?: (emp: Employee) => void;
  onEdit?: (emp: Employee) => void;
  onDownloadPdf?: (id: number) => void;
  onChangeStatus?: (id: number, status: string) => void;
  onIntegrate?: (emp: Employee) => void;
}

const STATUS_OPTIONS = [
  { value: 'active',     label: 'Actif' },
  { value: 'inactive',   label: 'Inactif' },
  { value: 'suspended',  label: 'Suspendu' },
  { value: 'on_leave',   label: 'En congé' },
  { value: 'trial',      label: "Période d'essai" },
  { value: 'terminated', label: 'Licencié' },
];

/* ── Skeleton ─────────────────────────────────────────────────── */
function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 8 }).map((_, i) => (
        <td key={i} style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ height: '12px', background: '#e2e8f0', borderRadius: '4px', width: i === 3 ? '70%' : '85%' }} />
        </td>
      ))}
    </tr>
  );
}

/* ── Menu 3-points ────────────────────────────────────────────── */
function RowMenu({ emp, isAdminSirh, onView, onEdit, onDownload, onChangeStatus, onIntegrate }: {
  emp: Employee;
  isAdminSirh?: boolean;
  onView: () => void;
  onEdit: () => void;
  onDownload: () => void;
  onChangeStatus: (status: string) => void;
  onIntegrate?: () => void;
}) {
  const [open, setOpen]           = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  const close = () => { setOpen(false); setStatusOpen(false); };

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); if (open) setStatusOpen(false); }}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem 0.4rem', color: '#6b7a99', borderRadius: '4px' }}
      >
        <MoreHorizontal size={16} />
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={close} />
          <div style={{
            position: 'absolute', right: 0, top: '100%', zIndex: 50,
            background: '#fff', borderRadius: '10px', border: '1px solid #e8edf5',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)', minWidth: '200px', overflow: 'visible',
          }}>
            {/* Consulter */}
            <button
              onClick={() => { onView(); close(); }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.65rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: '#374660', textAlign: 'left', borderBottom: '1px solid #f8fafc' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
            >
              <Eye size={13} /> Consulter la fiche
            </button>

            {/* Modifier */}
            <button
              onClick={() => { onEdit(); close(); }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.65rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: '#374660', textAlign: 'left', borderBottom: '1px solid #f8fafc' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
            >
              <Pencil size={13} /> Modifier
            </button>

            {/* Intégrer — visible Admin SIRH + employé Inactif uniquement */}
            {isAdminSirh && emp.status === 'Inactif' && onIntegrate && (
              <button
                onClick={() => { onIntegrate(); close(); }}
                style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.65rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: '#1a3a6b', fontWeight: '600', textAlign: 'left', borderBottom: '1px solid #f8fafc' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f4ff')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
              >
                <UserCheck size={13} /> Intégrer
              </button>
            )}

            {/* Changer le statut — sous-menu */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={(e) => { e.stopPropagation(); setStatusOpen((v) => !v); }}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '0.65rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: '#374660', textAlign: 'left', borderBottom: '1px solid #f8fafc' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <ToggleLeft size={13} /> Changer le statut
                </span>
                <span style={{ fontSize: '0.65rem', color: '#9aaccc' }}>▶</span>
              </button>

              {statusOpen && (
                <div style={{
                  position: 'absolute', right: '100%', top: 0, zIndex: 60,
                  background: '#fff', borderRadius: '10px', border: '1px solid #e8edf5',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.12)', minWidth: '160px', overflow: 'hidden',
                }}>
                  {STATUS_OPTIONS.map((s) => {
                    const { background } = getStatusStyle(s.label);
                    const isCurrent = (emp.status ?? '').toLowerCase().startsWith(s.value.slice(0, 4));
                    return (
                      <button
                        key={s.value}
                        onClick={() => { onChangeStatus(s.value); close(); }}
                        disabled={isCurrent}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%',
                          padding: '0.55rem 0.85rem', background: 'none', border: 'none',
                          cursor: isCurrent ? 'default' : 'pointer', fontSize: '0.78rem',
                          color: isCurrent ? '#9aaccc' : '#374660',
                          borderBottom: '1px solid #f8fafc',
                          opacity: isCurrent ? 0.5 : 1,
                        }}
                        onMouseEnter={(e) => { if (!isCurrent) e.currentTarget.style.background = '#f8fafc'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
                      >
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background, flexShrink: 0 }} />
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Télécharger fiche signalétique */}
            <button
              onClick={() => { onDownload(); close(); }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', width: '100%', padding: '0.65rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: '#374660', textAlign: 'left' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
            >
              <FileDown size={13} /> Fiche signalétique (PDF)
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ── Table ────────────────────────────────────────────────────── */
const thStyle: React.CSSProperties = {
  fontSize: '0.72rem', fontWeight: '700', color: '#fff', background: '#1a3a6b',
  padding: '0.9rem 1rem', whiteSpace: 'nowrap', textAlign: 'left',
  borderRight: '1px solid #2a4a7b',
};

export function EmployesTable({ employees, agenceMap, isLoading, isAdminSirh, onView, onEdit, onDownloadPdf, onChangeStatus, onIntegrate }: EmployesTableProps) {
  return (
    <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e8edf5' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
        <thead>
          <tr>
            <th style={thStyle}>Matricule</th>
            <th style={thStyle}>Nom</th>
            <th style={thStyle}>Prénom</th>
            <th style={thStyle}>Email</th>
            <th style={thStyle}>Poste</th>
            <th style={thStyle}>Agence</th>
            <th style={thStyle}>Statut</th>
            <th style={{ ...thStyle, borderRight: 'none', textAlign: 'center' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
            : employees.length === 0
              ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#9aaccc', fontSize: '0.8rem' }}>
                    Aucun employé trouvé.
                  </td>
                </tr>
              )
              : employees.map((emp) => {
                const statusLabel = emp.status ?? (emp.isActive !== false ? 'Actif' : 'Inactif');
                const st = getStatusStyle(statusLabel);
                return (
                  <tr
                    key={emp.id}
                    style={{ background: '#fff' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                  >
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.8rem', fontWeight: '600', color: '#374660', fontFamily: 'monospace' }}>
                      {emp.matricule}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.8rem', fontWeight: '700', color: '#1a2340' }}>
                      {emp.nom}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.8rem', color: '#374660' }}>
                      {emp.prenom}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.75rem', color: '#6b7a99', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {emp.email || '—'}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#374660' }}>
                      {emp.poste ?? '—'}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#374660' }}>
                      {getAgenceLabel(emp, agenceMap)}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
                      <span style={{ display: 'inline-block', padding: '0.2rem 0.65rem', borderRadius: '20px', fontSize: '0.68rem', fontWeight: '700', ...st }}>
                        {statusLabel}
                      </span>
                    </td>
                    <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', textAlign: 'center' }}>
                      <RowMenu
                        emp={emp}
                        isAdminSirh={isAdminSirh}
                        onView={() => onView?.(emp)}
                        onEdit={() => onEdit?.(emp)}
                        onDownload={() => onDownloadPdf?.(emp.id)}
                        onChangeStatus={(status) => onChangeStatus?.(emp.id, status)}
                        onIntegrate={onIntegrate ? () => onIntegrate(emp) : undefined}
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
