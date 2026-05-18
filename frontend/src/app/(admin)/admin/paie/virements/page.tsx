'use client';

import { TablePagination } from '@/components/shared';
import { VirementsTable } from '@/domains/paie/transfers/components/VirementsTable';
import {
  useVirements,
  ANNEES_VIREMENT,
} from '@/domains/paie/transfers/hooks/useVirements';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function VirementsPage() {
  const {
    virements,
    monthLabel,
    year,
    setYear,
    openDropdownIdx,
    currentPage,
    totalPages,
    previousMonth,
    nextMonth,
    setCurrentPage,
    toggleDropdown,
    closeDropdown,
    isLoading,
    isError,
    isFetching,
    error,
    refetch,
  } = useVirements();

  return (
    <div className="db-page" onClick={closeDropdown}>
      {/* En-tête & filtres */}
      <div
        style={{
          background: '#fff',
          border: '1px solid #e8edf5',
          borderRadius: '10px',
          padding: '2rem',
          marginBottom: '1.5rem',
        }}
      >
        <h1
          style={{
            fontSize: '1.25rem',
            fontWeight: '700',
            color: '#1a2340',
            margin: '0 0 0.25rem',
          }}
        >
          Fichiers de virement bancaire
        </h1>
        <p style={{ fontSize: '0.8rem', color: '#6b7a99', margin: '0 0 2rem' }}>
          Transmission des fichiers de virement de salaire à la banque.
        </p>

        {/* Période */}
        <div
          style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}
        >
          <span
            style={{ fontSize: '0.7rem', fontWeight: '600', color: '#6b7a99' }}
          >
            Période
          </span>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              overflow: 'hidden',
              width: 'fit-content',
            }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                previousMonth();
              }}
              style={{
                padding: '0.5rem 0.6rem',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: '#6b7a99',
                display: 'flex',
                alignItems: 'center',
              }}
              aria-label="Mois précédent"
            >
              <ChevronLeft size={14} />
            </button>
            <span
              style={{
                fontSize: '0.85rem',
                fontWeight: '600',
                color: '#1a2340',
                minWidth: '76px',
                textAlign: 'center',
              }}
            >
              {monthLabel}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                nextMonth();
              }}
              style={{
                padding: '0.5rem 0.6rem',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: '#6b7a99',
                display: 'flex',
                alignItems: 'center',
              }}
              aria-label="Mois suivant"
            >
              <ChevronRight size={14} />
            </button>
            <div
              style={{
                width: '1px',
                background: '#e2e8f0',
                height: '20px',
                margin: '0 0.25rem',
                flexShrink: 0,
              }}
            />
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              onClick={(e) => e.stopPropagation()}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: '0.85rem',
                fontWeight: '700',
                color: '#1a3a6b',
                cursor: 'pointer',
                outline: 'none',
                padding: '0 0.5rem',
                fontFamily: 'inherit',
              }}
            >
              {ANNEES_VIREMENT.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tableau */}
      <div
        style={{
          background: '#fff',
          border: '1px solid #e8edf5',
          borderRadius: '10px',
          overflow: 'visible',
          marginBottom: '1.5rem',
        }}
      >
        <VirementsTable
          virements={virements}
          openDropdownIdx={openDropdownIdx}
          onToggleDropdown={toggleDropdown}
          isLoading={isLoading}
          isError={isError}
          isFetching={isFetching}
          onRefetch={refetch}
          error={error}
        />
      </div>

      {/* Pagination */}
      <TablePagination
        page={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
