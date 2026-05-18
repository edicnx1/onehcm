'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import type { RefOption } from '../hooks/useReferentiels';

interface SearchableSelectProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: RefOption[];
  required?: boolean;
  disabled?: boolean;
}

export function SearchableSelect({
  label, value, onChange, options, required, disabled,
}: SearchableSelectProps) {
  const [open, setOpen]     = useState(false);
  const [search, setSearch] = useState('');
  const ref                 = useRef<HTMLDivElement>(null);

  const selected  = options.find((o) => o.value === value);
  const filtered  = options.filter((o) =>
    o.label.toLowerCase().includes(search.toLowerCase())
  );

  /* Ferme si clic extérieur */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const containerStyle: React.CSSProperties = {
    position: 'relative',
    marginBottom: '1rem',
    border: `1px solid ${open ? '#1a3a6b' : '#d0d7e8'}`,
    borderRadius: '10px',
    padding: '0.5rem 2.5rem 0.65rem 0.9rem',
    background: disabled ? '#f8fafc' : '#fafbfc',
    transition: 'border-color 0.15s',
    cursor: disabled ? 'default' : 'pointer',
  };

  const floatLabel: React.CSSProperties = {
    display: 'block',
    fontSize: '0.63rem',
    fontWeight: '600',
    color: open ? '#1a3a6b' : '#9aaccc',
    marginBottom: '0.2rem',
    lineHeight: 1,
    userSelect: 'none',
    pointerEvents: 'none',
    transition: 'color 0.15s',
  };

  const dropdownStyle: React.CSSProperties = {
    position: 'absolute',
    top: 'calc(100% + 4px)',
    left: 0,
    right: 0,
    zIndex: 200,
    background: '#fff',
    border: '1px solid #d0d7e8',
    borderRadius: '10px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
    overflow: 'hidden',
  };

  const searchRowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0.75rem',
    borderBottom: '1px solid #f1f5f9',
  };

  const searchInputStyle: React.CSSProperties = {
    flex: 1,
    border: 'none',
    outline: 'none',
    fontSize: '0.78rem',
    color: '#1a2340',
    background: 'transparent',
  };

  const listStyle: React.CSSProperties = {
    maxHeight: '200px',
    overflowY: 'auto',
  };

  const optStyle = (isActive: boolean): React.CSSProperties => ({
    padding: '0.6rem 0.75rem',
    fontSize: '0.78rem',
    cursor: 'pointer',
    background: isActive ? '#f0f4ff' : 'transparent',
    color: isActive ? '#1a3a6b' : '#374660',
    fontWeight: isActive ? '600' : '400',
  });

  return (
    <div style={containerStyle} ref={ref} onClick={() => { if (!disabled) setOpen((v) => !v); }}>
      {/* Label fixe en haut */}
      <label style={floatLabel}>
        {label}{required && <span style={{ color: '#ef4444' }}> *</span>}
      </label>

      {/* Valeur sélectionnée */}
      <span style={{ fontSize: '0.85rem', color: selected ? '#1a2340' : '#c4cdd8', display: 'block', lineHeight: 1.4 }}>
        {selected?.label ?? (open ? '' : '—')}
      </span>

      {/* Icônes droite */}
      <div style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', gap: '4px' }}>
        {selected && !disabled && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onChange(''); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9aaccc', display: 'flex', padding: 0 }}
          >
            <X size={12} />
          </button>
        )}
        <ChevronDown
          size={13}
          color="#9aaccc"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.15s' }}
        />
      </div>

      {open && (
        <div style={dropdownStyle}>
          <div style={searchRowStyle}>
            <Search size={13} color="#9aaccc" />
            <input
              autoFocus
              style={searchInputStyle}
              placeholder="Rechercher…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={listStyle}>
            {filtered.length === 0 ? (
              <div style={{ padding: '0.75rem', fontSize: '0.75rem', color: '#9aaccc', textAlign: 'center' }}>
                Aucun résultat
              </div>
            ) : (
              filtered.map((opt) => (
                <div
                  key={opt.value}
                  style={optStyle(opt.value === value)}
                  onMouseEnter={(e) => { if (opt.value !== value) (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                  onMouseLeave={(e) => { if (opt.value !== value) (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
                  onClick={() => { onChange(opt.value); setOpen(false); setSearch(''); }}
                >
                  {opt.label}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
