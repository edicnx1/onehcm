'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface TablePaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function TablePagination({ page, totalPages, onPageChange }: TablePaginationProps) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.4rem' }}>
      <button
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page === 1}
        style={{
          width: '36px',
          height: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: 'none',
          borderRadius: '50%',
          background: '#e2e8f0', // bg-slate-200
          cursor: page === 1 ? 'not-allowed' : 'pointer',
          color: page === 1 ? '#cbd5e1' : '#0f172a', // text-slate-900
          transition: 'all 0.2s',
        }}
      >
        <ChevronLeft size={16} strokeWidth={3} />
      </button>

      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          style={{
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            borderRadius: '50%',
            background: page === p ? '#173F7A' : '#e2e8f0',
            color: page === p ? '#fff' : '#334155', // text-slate-700
            fontWeight: '600',
            fontSize: '0.875rem',
            cursor: 'pointer',
            boxShadow: page === p ? '0 4px 10px rgba(23, 63, 122, 0.2)' : 'none',
            transition: 'all 0.2s',
          }}
        >
          {p}
        </button>
      ))}

      <button
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        style={{
          width: '36px',
          height: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: 'none',
          borderRadius: '50%',
          background: '#e2e8f0',
          cursor: page === totalPages ? 'not-allowed' : 'pointer',
          color: page === totalPages ? '#cbd5e1' : '#0f172a',
          transition: 'all 0.2s',
        }}
      >
        <ChevronRight size={16} strokeWidth={3} />
      </button>
    </div>
  );
}
