import { Search, MoreHorizontal } from 'lucide-react';
import type { PreBulletinRow } from '../types/pre-bulletins.types';
import {
  MOCK_PRE_BULLETINS,
  getStatusStyle,
} from '../types/pre-bulletins.types';

interface PreBulletinsTableProps {
  selectedRows: number[];
  isAllSelected: boolean;
  onToggleAll: () => void;
  onToggleRow: (idx: number) => void;
  openDropdownIdx: number | null;
  onToggleDropdown: (idx: number) => void;
  onConsult?: (row: PreBulletinRow) => void;
}

export function PreBulletinsTable({
  selectedRows,
  isAllSelected,
  onToggleAll,
  onToggleRow,
  openDropdownIdx,
  onToggleDropdown,
  onConsult,
}: PreBulletinsTableProps) {
  return (
    <div className="db-table-wrap" style={{ overflow: 'visible' }}>
      <table className="db-table">
        <thead>
          <tr>
            <th style={{ width: '40px' }}>
              <input
                type="checkbox"
                checked={isAllSelected}
                onChange={onToggleAll}
                style={{ cursor: 'pointer' }}
              />
            </th>
            <th>Agent</th>
            <th>Agence</th>
            <th>Net à payer</th>
            <th>Anomalie / Alerte</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {MOCK_PRE_BULLETINS.map((row, i) => {
            const st = getStatusStyle(row.status);
            return (
              <tr
                key={i}
                style={{
                  background: selectedRows.includes(i)
                    ? '#f8fafc'
                    : 'transparent',
                }}
              >
                <td>
                  <input
                    type="checkbox"
                    checked={selectedRows.includes(i)}
                    onChange={() => onToggleRow(i)}
                    style={{ cursor: 'pointer' }}
                  />
                </td>
                <td style={{ fontWeight: '600', color: '#374660' }}>
                  {row.agent}
                </td>
                <td style={{ color: '#6b7a99' }}>{row.agence}</td>
                <td style={{ fontWeight: '700', color: '#1a2340' }}>
                  {row.net}
                </td>
                <td>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '20px',
                      fontSize: '0.65rem',
                      fontWeight: '600',
                      background: st.background,
                      color: st.color,
                    }}
                  >
                    {row.status}
                  </span>
                </td>
                <td style={{ position: 'relative' }}>
                  <button
                    className="db-link-btn"
                    title="Options"
                    onClick={() => onToggleDropdown(i)}
                  >
                    <MoreHorizontal size={16} style={{ color: '#1a2340' }} />
                  </button>

                  {openDropdownIdx === i && (
                    <div
                      style={{
                        position: 'absolute',
                        right: '1rem',
                        top: '1.5rem',
                        background: '#fff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '6px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        zIndex: 50,
                        minWidth: '120px',
                        display: 'flex',
                        flexDirection: 'column',
                        padding: '0.25rem 0',
                      }}
                    >
                      <button
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          padding: '0.5rem 1rem',
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          fontSize: '0.75rem',
                          color: '#374660',
                          textAlign: 'left',
                        }}
                        onMouseOver={(e) =>
                          (e.currentTarget.style.background = '#f1f5f9')
                        }
                        onMouseOut={(e) =>
                          (e.currentTarget.style.background = 'transparent')
                        }
                        onClick={() => onConsult?.(row)}
                      >
                        <Search size={14} color="#6b7a99" /> Consulter
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
