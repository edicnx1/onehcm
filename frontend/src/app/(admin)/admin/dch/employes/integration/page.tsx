'use client';

import { useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';

import { IntegrationEmployeModal } from '@/domains/dch/employees/components/IntegrationEmployeModal';
import { usePendingEmployes, type PendingEmployee } from '@/domains/dch/employees/hooks/usePendingEmployes';

const PAGE_SIZE = 10;

const CONTRACT_OPTIONS = ['Tous', 'CDI', 'CDD', 'STAGE', 'INTERIM'];

/* ── Skeleton ─────────────────────────────────────────────────── */
function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 7 }).map((_, i) => (
        <td key={i} style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ height: '12px', background: '#e2e8f0', borderRadius: '4px', width: i === 0 ? '40%' : '65%' }} />
        </td>
      ))}
    </tr>
  );
}

/* ── Badge statut ─────────────────────────────────────────────── */
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    inactive: { bg: '#fef3c7', color: '#92400e' },
    active:   { bg: '#dcfce7', color: '#166534' },
    pending:  { bg: '#dbeafe', color: '#1d4ed8' },
  };
  const style = map[status?.toLowerCase()] ?? { bg: '#f1f5f9', color: '#64748b' };
  return (
    <span style={{ ...style, display: 'inline-block', padding: '0.2rem 0.65rem', borderRadius: '20px', fontSize: '0.68rem', fontWeight: '700' }}>
      {status ?? '—'}
    </span>
  );
}

/* ── Pagination ───────────────────────────────────────────────── */
function PageBtn({ n, active, onClick }: { n: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{ width: '28px', height: '28px', border: 'none', cursor: 'pointer', background: active ? '#1a3a6b' : '#f1f5f9', color: active ? '#fff' : '#374660', borderRadius: '50%', fontSize: '0.75rem', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      {n}
    </button>
  );
}

const thStyle: React.CSSProperties = {
  fontSize: '0.72rem', fontWeight: '700', color: '#fff', background: '#1a3a6b',
  padding: '0.9rem 1rem', whiteSpace: 'nowrap', textAlign: 'left',
  borderRight: '1px solid #2a4a7b',
};

export default function IntegrationEmployesPage() {
  const {
    pendingList, isLoading, error,
    isGenerating, isIntegrating,
    generateMatricule, integrateEmployee, refetch,
  } = usePendingEmployes();

  /* ── Filtres ──────────────────────────────────────────────────── */
  const [search, setSearch]           = useState('');
  const [contractFilter, setContract] = useState('');
  const [dateFrom, setDateFrom]       = useState('');
  const [dateTo, setDateTo]           = useState('');
  const [page, setPage]               = useState(1);

  /* ── Modal ───────────────────────────────────────────────────── */
  const [selectedEmp, setSelectedEmp] = useState<PendingEmployee | null>(null);
  const [modalOpen, setModalOpen]     = useState(false);

  const openModal  = (emp: PendingEmployee) => { setSelectedEmp(emp); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setSelectedEmp(null); };

  /* ── Filtrage + pagination client-side ───────────────────────── */
  const filtered = useMemo(() => {
    let list = pendingList;

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((e) =>
        (e.nom ?? '').toLowerCase().includes(q) ||
        (e.prenom ?? '').toLowerCase().includes(q) ||
        (e.tempMatricule ?? '').toLowerCase().includes(q)
      );
    }
    if (contractFilter) {
      list = list.filter((e) => (e.contractType ?? '').toUpperCase() === contractFilter.toUpperCase());
    }
    if (dateFrom) {
      list = list.filter((e) => e.hireDate && e.hireDate >= dateFrom);
    }
    if (dateTo) {
      list = list.filter((e) => e.hireDate && e.hireDate <= dateTo);
    }
    return list;
  }, [pendingList, search, contractFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleFilterChange = (cb: () => void) => { cb(); setPage(1); };
  const navPage = (dir: number) => {
    const next = page + dir;
    if (next >= 1 && next <= totalPages) setPage(next);
  };

  /* ── Reset filtres ────────────────────────────────────────────── */
  const resetFilters = () => {
    setSearch(''); setContract(''); setDateFrom(''); setDateTo(''); setPage(1);
  };
  const hasFilters = search || contractFilter || dateFrom || dateTo;

  return (
    <div className="db-page">
      <div style={{ background: '#fff', borderRadius: '10px', padding: '1.75rem', border: '1px solid #e8edf5' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#1a2340', margin: '0 0 0.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={18} style={{ color: '#1a3a6b' }} />
              Intégration des employés
            </h1>
            <p style={{ fontSize: '0.75rem', color: '#6b7a99', margin: 0 }}>
              Employés créés par le RH en attente d&apos;activation — assigner le matricule, le rôle et l&apos;email.
            </p>
          </div>
          {!isLoading && (
            <div style={{ background: '#fef3c7', color: '#92400e', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '700', flexShrink: 0 }}>
              {filtered.length} en attente
            </div>
          )}
        </div>

        {/* Filtres */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>

          {/* Recherche */}
          <div style={{ position: 'relative', flex: 1, minWidth: '220px', maxWidth: '360px' }}>
            <input
              type="text"
              placeholder="Nom, prénom, matricule…"
              value={search}
              onChange={(e) => handleFilterChange(() => setSearch(e.target.value))}
              style={{ width: '100%', padding: '0.5rem 1rem 0.5rem 2.5rem', border: '1px solid #d0d7e8', borderRadius: '6px', fontSize: '0.75rem', outline: 'none', color: '#1a2340', boxSizing: 'border-box' }}
            />
            <Search size={14} color="#9aaccc" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
          </div>

          {/* Type de contrat */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <label style={{ fontSize: '0.65rem', fontWeight: '600', color: '#1a2340' }}>Type de contrat</label>
            <div style={{ position: 'relative' }}>
              <select
                value={contractFilter}
                onChange={(e) => handleFilterChange(() => setContract(e.target.value === 'Tous' ? '' : e.target.value))}
                style={{ padding: '0.45rem 2rem 0.45rem 0.75rem', border: '1px solid #d0d7e8', borderRadius: '6px', fontSize: '0.75rem', color: '#374660', outline: 'none', background: '#fff', minWidth: '110px', appearance: 'none', cursor: 'pointer' }}
              >
                {CONTRACT_OPTIONS.map((c) => <option key={c} value={c === 'Tous' ? '' : c}>{c}</option>)}
              </select>
              <span style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.6rem', color: '#9aaccc', pointerEvents: 'none' }}>▼</span>
            </div>
          </div>

          {/* Date embauche — de */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <label style={{ fontSize: '0.65rem', fontWeight: '600', color: '#1a2340' }}>Embauche — du</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => handleFilterChange(() => setDateFrom(e.target.value))}
              style={{ padding: '0.45rem 0.75rem', border: '1px solid #d0d7e8', borderRadius: '6px', fontSize: '0.75rem', color: '#374660', outline: 'none', background: '#fff', cursor: 'pointer' }}
            />
          </div>

          {/* Date embauche — au */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <label style={{ fontSize: '0.65rem', fontWeight: '600', color: '#1a2340' }}>au</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => handleFilterChange(() => setDateTo(e.target.value))}
              style={{ padding: '0.45rem 0.75rem', border: '1px solid #d0d7e8', borderRadius: '6px', fontSize: '0.75rem', color: '#374660', outline: 'none', background: '#fff', cursor: 'pointer' }}
            />
          </div>

          {/* Reset */}
          {hasFilters && (
            <button
              onClick={resetFilters}
              style={{ padding: '0.45rem 0.85rem', border: '1px solid #d0d7e8', borderRadius: '6px', background: '#fff', fontSize: '0.75rem', color: '#6b7a99', cursor: 'pointer', alignSelf: 'flex-end' }}
            >
              Réinitialiser
            </button>
          )}
        </div>

        {/* Erreur */}
        {error && (
          <div style={{ padding: '1rem', background: '#fef2f2', borderRadius: '8px', color: '#ef4444', fontSize: '0.8rem', marginBottom: '1rem' }}>
            {error}
            <button onClick={refetch} style={{ marginLeft: '1rem', fontWeight: '700', color: '#1a3a6b', background: 'none', border: 'none', cursor: 'pointer' }}>Réessayer</button>
          </div>
        )}

        {/* Tableau */}
        <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e8edf5' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '750px' }}>
            <thead>
              <tr>
                <th style={thStyle}>Matricule temp.</th>
                <th style={thStyle}>Nom</th>
                <th style={thStyle}>Prénom</th>
                <th style={thStyle}>Email</th>
                <th style={thStyle}>Contrat</th>
                <th style={thStyle}>Date d&apos;embauche</th>
                <th style={thStyle}>Statut</th>
                <th style={{ ...thStyle, borderRight: 'none', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
                : pageItems.length === 0
                  ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#9aaccc', fontSize: '0.8rem' }}>
                        {pendingList.length === 0
                          ? 'Aucun employé en attente d\'intégration.'
                          : 'Aucun résultat pour ces filtres.'}
                      </td>
                    </tr>
                  )
                  : pageItems.map((emp) => (
                    <tr
                      key={emp.id}
                      style={{ background: '#fff' }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                    >
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', fontFamily: 'monospace', fontWeight: '600', color: '#374660' }}>
                        {emp.tempMatricule ?? '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.8rem', fontWeight: '700', color: '#1a2340' }}>
                        {emp.nom}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.8rem', color: '#374660' }}>
                        {emp.prenom}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.75rem', color: '#6b7a99', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {emp.email ?? '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#374660' }}>
                        {emp.contractType ?? '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', fontSize: '0.78rem', color: '#374660', whiteSpace: 'nowrap' }}>
                        {emp.hireDate ? new Date(emp.hireDate).toLocaleDateString('fr-FR') : '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
                        <StatusBadge status={emp.status} />
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid #f1f5f9', textAlign: 'center' }}>
                        <button
                          onClick={() => openModal(emp)}
                          style={{
                            padding: '0.35rem 0.9rem', background: '#1a3a6b', color: '#fff',
                            border: 'none', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '700',
                            cursor: 'pointer', whiteSpace: 'nowrap',
                          }}
                        >
                          Intégrer
                        </button>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!isLoading && totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.35rem', marginTop: '1.5rem' }}>
            <button onClick={() => navPage(-1)} disabled={page === 1}
              style={{ border: 'none', background: 'none', cursor: page === 1 ? 'default' : 'pointer', color: page === 1 ? '#cbd5e1' : '#6b7a99', fontSize: '1rem' }}>←</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <PageBtn key={n} n={n} active={n === page} onClick={() => setPage(n)} />
            ))}
            <button onClick={() => navPage(1)} disabled={page === totalPages}
              style={{ border: 'none', background: 'none', cursor: page === totalPages ? 'default' : 'pointer', color: page === totalPages ? '#cbd5e1' : '#6b7a99', fontSize: '1rem' }}>→</button>
          </div>
        )}
      </div>

      {/* Modal d'intégration */}
      <IntegrationEmployeModal
        isOpen={modalOpen}
        employee={selectedEmp}
        isGenerating={isGenerating}
        isIntegrating={isIntegrating}
        onClose={closeModal}
        onGenerateMatricule={generateMatricule}
        onSubmit={async (id, payload) => {
          const ok = await integrateEmployee(id, payload);
          if (ok) refetch();
          return ok;
        }}
      />
    </div>
  );
}
