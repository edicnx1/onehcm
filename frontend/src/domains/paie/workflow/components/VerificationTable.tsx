import { MoreHorizontal, Search } from 'lucide-react';
import type { VerificationRow } from '../types/verification.types';
import {
  MOCK_VERIFICATION_ROWS,
  getStatusStyle,
} from '../types/verification.types';

interface VerificationTableProps {
  rows?: VerificationRow[];
  openDropdownIdx: number | null;
  onToggleDropdown: (idx: number) => void;
}

export function VerificationTable({
  rows = MOCK_VERIFICATION_ROWS,
  openDropdownIdx,
  onToggleDropdown,
}: VerificationTableProps) {
  return (
    <div className="db-table-wrap" style={{ overflow: 'visible' }}>
      <table className="db-table">
        <thead>
          <tr>
            <th>Agent</th>
            <th>Agence</th>
            <th>Type</th>
            <th>Détail</th>
            <th>Date d&apos;effet</th>
            <th>Anomalie/Alerte</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const st = getStatusStyle(row.status);
            return (
              <tr key={i}>
                <td style={{ fontWeight: '600', color: '#374660' }}>
                  {row.agent}
                </td>
                <td style={{ color: '#6b7a99' }}>{row.agence}</td>
                <td style={{ color: '#6b7a99' }}>{row.type}</td>
                <td style={{ color: '#6b7a99' }}>{row.detail}</td>
                <td style={{ color: '#6b7a99' }}>{row.date}</td>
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
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleDropdown(i);
                    }}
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
