'use client';

import { Edit2, Eye } from 'lucide-react';
import type { ColumnDef, PayrollItem } from '../types/rubriques.types';

interface RubriquesTableProps {
  items: PayrollItem[];
  columns: ColumnDef[];
  isLoading?: boolean;
  onView: (item: PayrollItem) => void;
  onEdit: (item: PayrollItem) => void;
  onToggleStatus: (item: PayrollItem) => void;
}

/* ── Toggle switch ──────────────────────────────────────────────────── */
function StatusToggle({ active, onChange }: { active: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      onClick={onChange}
      style={{
        width: '36px', height: '20px',
        background: active ? '#22c55e' : '#cbd5e1',
        borderRadius: '10px', position: 'relative',
        border: 'none', cursor: 'pointer', transition: 'background 0.2s', flexShrink: 0,
      }}
    >
      <span style={{
        width: '14px', height: '14px', background: '#fff',
        borderRadius: '50%', position: 'absolute', top: '3px',
        left: active ? '19px' : '3px', transition: 'left 0.2s', display: 'block',
      }} />
    </button>
  );
}

/* ── Cellule tronquée avec tooltip natif ─────────────────────────── */
function Cell({ value, width }: { value: string; width?: string }) {
  return (
    <td title={value} style={{
      maxWidth: width ?? '120px', overflow: 'hidden', textOverflow: 'ellipsis',
      whiteSpace: 'nowrap', fontSize: '0.72rem', color: '#374660',
      padding: '0.65rem 0.75rem', borderBottom: '1px solid #f1f5f9',
    }}>
      {value || '—'}
    </td>
  );
}

/* ── Skeleton row ─────────────────────────────────────────────────── */
function SkeletonRow({ colCount }: { colCount: number }) {
  return (
    <tr>
      {Array.from({ length: colCount }).map((_, i) => (
        <td key={i} style={{ padding: '0.65rem 0.75rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ height: '12px', background: '#e2e8f0', borderRadius: '4px', width: '80%' }} />
        </td>
      ))}
    </tr>
  );
}

/* ── Badge booléen ────────────────────────────────────────────────── */
function BoolBadge({ value }: { value: boolean | undefined }) {
  if (value === undefined) return <span style={{ color: '#c0ccdc', fontSize: '0.7rem' }}>—</span>;
  return (
    <span style={{ fontSize: '0.65rem', fontWeight: '700', padding: '0.15rem 0.45rem', borderRadius: '4px', background: value ? '#dcfce7' : '#f1f5f9', color: value ? '#166534' : '#94a3b8' }}>
      {value ? 'Oui' : 'Non'}
    </span>
  );
}

/* ── Résolution de la valeur d'une colonne ────────────────────────── */
function getValue(item: PayrollItem, key: string): string {
  switch (key) {
    case 'code':            return item.code;
    case 'classification':  return item.classification;
    case 'labelFr':         return item.labelFr;
    case 'labelEn':         return item.labelEn ?? '';
    case 'section':         return item.section ?? '';
    case 'template':        return item.template ?? '';
    case 'formulaCode':     return item.formulaCode ?? '';
    case 'legacyCodes':     return (item.legacyCodes ?? []).join(', ');
    case 'displayOrder':    return String(item.displayOrder ?? 0);
    case 'printOnPayslip':  return item.printOnPayslip ? 'Oui' : 'Non';
    case 'taux':            return item.taux != null ? `${item.taux}%` : '—';
    default:                return '';
  }
}

/* ── Colonnes avec rendu personnalisé ─────────────────────────────── */
function CustomCell({ item, colKey }: { item: PayrollItem; colKey: string }) {
  if (colKey === 'isIrpp')   return <BoolBadge value={item.isIrpp} />;
  if (colKey === 'isCnss')   return <BoolBadge value={item.isCnss} />;
  if (colKey === 'isCnamgs') return <BoolBadge value={item.isCnamgs} />;
  return null;
}

const CUSTOM_COLS = new Set(['isIrpp', 'isCnss', 'isCnamgs']);

/* ── Composant principal ──────────────────────────────────────────── */
export function RubriquesTable({ items, columns, isLoading, onView, onEdit, onToggleStatus }: RubriquesTableProps) {
  const visibleCols = columns.filter((c) => c.visible);
  const colCount = visibleCols.length;

  const thStyle: React.CSSProperties = {
    fontSize: '0.68rem', fontWeight: '600', color: '#fff', background: '#1a3a6b',
    padding: '0.65rem 0.75rem', whiteSpace: 'nowrap', textAlign: 'left',
    borderRight: '1px solid #2a4a7b', position: 'sticky', top: 0, zIndex: 1,
  };

  return (
    <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e8edf5' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
        <thead>
          <tr>
            {visibleCols.map((col) => (
              <th key={col.key} style={{ ...thStyle, width: col.width }}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} colCount={colCount} />)
            : items.length === 0
              ? (
                <tr>
                  <td colSpan={colCount} style={{ textAlign: 'center', padding: '3rem', color: '#9aaccc', fontSize: '0.8rem' }}>
                    Aucune rubrique trouvée.
                  </td>
                </tr>
              )
              : items.map((item) => (
                <tr
                  key={item.code}
                  style={{ background: '#fff' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                >
                  {visibleCols.map((col) => {
                    if (col.key === 'status') {
                      return (
                        <td key="status" style={{ padding: '0.65rem 0.75rem', borderBottom: '1px solid #f1f5f9' }}>
                          <StatusToggle active={item.isActive ?? true} onChange={() => onToggleStatus(item)} />
                        </td>
                      );
                    }
                    if (col.key === 'action') {
                      return (
                        <td key="action" style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid #f1f5f9' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <button
                              onClick={() => onView(item)} title="Consulter"
                              style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', cursor: 'pointer', padding: '0.35rem', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' }}
                              onMouseEnter={(e) => { e.currentTarget.style.background = '#dcfce7'; e.currentTarget.style.borderColor = '#86efac'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.background = '#f0fdf4'; e.currentTarget.style.borderColor = '#bbf7d0'; }}
                            >
                              <Eye size={16} color="#16a34a" />
                            </button>
                            <button
                              onClick={() => onEdit(item)} title="Modifier"
                              style={{ background: '#eff6ff', border: '1px solid #bfdbfe', cursor: 'pointer', padding: '0.35rem', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' }}
                              onMouseEnter={(e) => { e.currentTarget.style.background = '#dbeafe'; e.currentTarget.style.borderColor = '#93c5fd'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.background = '#eff6ff'; e.currentTarget.style.borderColor = '#bfdbfe'; }}
                            >
                              <Edit2 size={16} color="#2563eb" />
                            </button>
                          </div>
                        </td>
                      );
                    }
                    if (CUSTOM_COLS.has(col.key)) {
                      return (
                        <td key={col.key} style={{ padding: '0.65rem 0.75rem', borderBottom: '1px solid #f1f5f9' }}>
                          <CustomCell item={item} colKey={col.key} />
                        </td>
                      );
                    }
                    return <Cell key={col.key} value={getValue(item, col.key)} width={col.width} />;
                  })}
                </tr>
              ))
          }
        </tbody>
      </table>
    </div>
  );
}
