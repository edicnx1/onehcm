'use client';

import {
  getStatutCongeLabel,
  getStatutCongeStyle,
} from '@/domains/dch/leave/types/conges.types';
import { useLeaveList } from '@/domains/dch/leave/hooks/useLeaveList';
import {
  AppSelect,
  AppSelectOption,
  ErrorState,
  SearchInput,
  StatusBadge,
  TablePagination,
} from '@/components/shared';
import { CalendarOff, Eye, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

const ITEMS_PAR_PAGE = 10;

export default function GestionCongesPage() {
  const router = useRouter();
  const {
    data: leaves = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useLeaveList();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('Tous');
  const [filterStatut, setFilterStatut] = useState('Tous');
  const [page, setPage] = useState(1);

  const optionsType = useMemo<AppSelectOption[]>(() => {
    const unique = [
      ...new Set(leaves.map((l) => l.absencetype).filter(Boolean)),
    ];
    return [
      { value: 'Tous', label: 'Tous' },
      ...unique.map((t) => ({ value: t, label: t })),
    ];
  }, [leaves]);

  const optionsStatut = useMemo<AppSelectOption[]>(() => {
    const seenLabels = new Set<string>();
    const options: AppSelectOption[] = [{ value: 'Tous', label: 'Tous' }];
    leaves.forEach((l) => {
      if (!l.status) return;
      const label = getStatutCongeLabel(l.status);
      if (!seenLabels.has(label)) {
        seenLabels.add(label);
        options.push({ value: label, label });
      }
    });
    return options;
  }, [leaves]);

  const q = searchQuery.toLowerCase().trim();

  const filteredData = useMemo(() => {
    return leaves.filter((d) => {
      const matchSearch =
        q === '' ||
        d.employeename?.toLowerCase().includes(q) ||
        d.absencetype?.toLowerCase().includes(q) ||
        getStatutCongeLabel(d.status).toLowerCase().includes(q);
      const matchType = filterType === 'Tous' || d.absencetype === filterType;
      const matchStatut =
        filterStatut === 'Tous' ||
        getStatutCongeLabel(d.status) === filterStatut;
      return matchSearch && matchType && matchStatut;
    });
  }, [leaves, q, filterType, filterStatut]);

  const agentExisteDansLesDonnees = useMemo(() => {
    if (q === '') return true;
    return leaves.some(
      (d) =>
        d.employeename?.toLowerCase().includes(q) ||
        d.absencetype?.toLowerCase().includes(q) ||
        getStatutCongeLabel(d.status).toLowerCase().includes(q)
    );
  }, [leaves, q]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredData.length / ITEMS_PAR_PAGE)
  );

  const paginatedData = filteredData.slice(
    (page - 1) * ITEMS_PAR_PAGE,
    page * ITEMS_PAR_PAGE
  );

  return (
    <div className="db-page">
      {/* ── En-tête & filtres ─────────────────────────────────────────────── */}
      <div
        style={{
          background: '#fff',
          border: '1px solid #e8edf5',
          borderRadius: '10px',
          padding: '2rem',
          marginBottom: '1.5rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1.5rem',
          }}
        >
          {/* Titre */}
          <div>
            <h1
              style={{
                fontSize: '1.25rem',
                fontWeight: '700',
                color: '#1a2340',
                margin: '0 0 0.25rem',
              }}
            >
              Gestion de demande des congés
            </h1>
            <p style={{ fontSize: '0.8rem', color: '#6b7a99', margin: 0 }}>
              Gérer le flow de validation de demande de congés de vos agents.
            </p>
          </div>

          {/* Filtres */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: '1rem',
              flexWrap: 'wrap',
            }}
          >
            <SearchInput
              value={searchQuery}
              onChange={(v) => {
                setSearchQuery(v);
                setPage(1);
              }}
              placeholder="Chercher un agent..."
              className="min-w-[240px]"
              iconPosition="right"
            />

            <AppSelect
              label="Par Type"
              value={filterType}
              onValueChange={(v) => {
                setFilterType(v);
                setPage(1);
              }}
              options={optionsType}
              triggerClassName="min-w-[130px]"
            />

            <AppSelect
              label="Par Statut"
              value={filterStatut}
              onValueChange={(v) => {
                setFilterStatut(v);
                setPage(1);
              }}
              options={optionsStatut}
              triggerClassName="min-w-[130px]"
            />
          </div>
        </div>
      </div>

      {/* ── Tableau ───────────────────────────────────────────────────────── */}
      <div
        style={{
          background: '#fff',
          border: '1px solid #e8edf5',
          borderRadius: '10px',
          overflow: 'hidden',
          marginBottom: '1.5rem',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#1a3a6b' }}>
              {['Agent', 'Type', 'Période', 'Durée', 'Statut', 'Action'].map(
                (col) => (
                  <th
                    key={col}
                    style={{
                      padding: '0.9rem 1.25rem',
                      textAlign: 'left',
                      color: '#fff',
                      fontWeight: '600',
                      fontSize: '0.82rem',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {col}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td
                  colSpan={6}
                  style={{ padding: '3rem', textAlign: 'center' }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.75rem',
                    }}
                  >
                    <RefreshCw
                      size={28}
                      color="#cbd5e1"
                      strokeWidth={1.5}
                      className="animate-spin"
                    />
                    <span
                      style={{
                        fontSize: '0.85rem',
                        color: '#94a3b8',
                        fontWeight: '500',
                      }}
                    >
                      Chargement des demandes de congés...
                    </span>
                  </div>
                </td>
              </tr>
            ) : isError ? (
              <ErrorState
                error={error}
                onRetry={refetch}
                isFetching={isFetching}
                colSpan={6}
              />
            ) : paginatedData.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  style={{ padding: '3rem', textAlign: 'center' }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.75rem',
                    }}
                  >
                    <CalendarOff size={40} color="#cbd5e1" strokeWidth={1.5} />
                    {q !== '' && !agentExisteDansLesDonnees ? (
                      <>
                        <span
                          style={{
                            fontSize: '0.85rem',
                            color: '#1a2340',
                            fontWeight: '600',
                          }}
                        >
                          Aucun résultat pour &laquo;&nbsp;{searchQuery}
                          &nbsp;&raquo;
                        </span>
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                          Aucun agent ou demande ne correspond à cette
                          recherche.
                        </span>
                      </>
                    ) : q !== '' ? (
                      <>
                        <span
                          style={{
                            fontSize: '0.85rem',
                            color: '#1a2340',
                            fontWeight: '600',
                          }}
                        >
                          Aucune demande pour &laquo;&nbsp;{searchQuery}
                          &nbsp;&raquo; avec ces filtres
                        </span>
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                          Essayez de modifier le type ou le statut sélectionné.
                        </span>
                      </>
                    ) : filterType !== 'Tous' || filterStatut !== 'Tous' ? (
                      <>
                        <span
                          style={{
                            fontSize: '0.85rem',
                            color: '#1a2340',
                            fontWeight: '600',
                          }}
                        >
                          Aucune demande ne correspond aux filtres sélectionnés.
                        </span>
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                          Essayez de modifier ou réinitialiser les filtres.
                        </span>
                      </>
                    ) : (
                      <span
                        style={{
                          fontSize: '0.85rem',
                          color: '#94a3b8',
                          fontWeight: '500',
                        }}
                      >
                        Aucune demande de congé trouvée.
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              paginatedData.map((demande, i) => {
                const badgeStyle = getStatutCongeStyle(demande.status);
                const isLast = i === paginatedData.length - 1;
                const dateDebut = demande.startdate
                  ? new Date(demande.startdate).toLocaleDateString('fr-FR')
                  : '—';
                const dateFin = demande.enddate
                  ? new Date(demande.enddate).toLocaleDateString('fr-FR')
                  : '—';
                return (
                  <tr
                    key={demande.id}
                    style={{
                      borderBottom: isLast ? 'none' : '1px solid #f1f5f9',
                    }}
                  >
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <div
                        style={{
                          fontWeight: '700',
                          color: '#1a2340',
                          fontSize: '0.85rem',
                          lineHeight: '1.3',
                        }}
                      >
                        {demande.employeename}
                      </div>
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                        maxWidth: '200px',
                      }}
                    >
                      {demande.absencetype}
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                      }}
                    >
                      {dateDebut}
                      {demande.enddate && demande.enddate !== demande.startdate
                        ? ` – ${dateFin}`
                        : ''}
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                        fontWeight: '600',
                      }}
                    >
                      {demande.duration != null
                        ? `${demande.duration} jours`
                        : '—'}
                    </td>
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <StatusBadge
                        label={getStatutCongeLabel(demande.status)}
                        badgeStyle={badgeStyle}
                      />
                    </td>
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <button
                        onClick={() =>
                          router.push(`/admin/dch/conges/${demande.id}`)
                        }
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#94a3b8',
                          display: 'flex',
                          alignItems: 'center',
                          padding: '0.25rem',
                          borderRadius: '4px',
                        }}
                        title="Voir le détail"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ────────────────────────────────────────────────────── */}
      <TablePagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
