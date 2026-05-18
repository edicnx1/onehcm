'use client';

import {
  getStatutApprobationLabel,
  getStatutApprobationStyle,
  type ApprobationType,
} from '@/domains/dch/approbation/types/approbation.types';
import { useApprobationList } from '@/domains/dch/approbation/hooks/useApprobationList';
import {
  AppSelect,
  AppSelectOption,
  ErrorState,
  SearchInput,
  StatusBadge,
  TablePagination,
} from '@/components/shared';
import {
  CalendarX,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

/* ── Constantes ─────────────────────────────────────────────────────────── */

const MOIS = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

const ANNEES = Array.from({ length: 61 }, (_, i) => 1990 + i);
const ITEMS_PAR_PAGE = 10;

const TYPE_LABELS: Record<ApprobationType, string> = {
  HEURES_SUP: 'Heures Supplémentaires',
  AVIS_EVENEMENT: "Avis d'Évènement",
};

const OPTIONS_TYPE: AppSelectOption[] = [
  { value: 'Tous', label: 'Tous' },
  { value: 'HEURES_SUP', label: 'Heures Supplémentaires' },
  { value: 'AVIS_EVENEMENT', label: "Avis d'Évènement" },
];

/* ── Page ───────────────────────────────────────────────────────────────── */

export default function ApprobationDonneesPage() {
  const router = useRouter();
  const {
    data: items = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useApprobationList();

  const [searchQuery, setSearchQuery] = useState('');
  const [moisIndex, setMoisIndex] = useState(() => new Date().getMonth());
  const [annee, setAnnee] = useState(() => new Date().getFullYear());
  const [filterType, setFilterType] = useState('Tous');
  const [filterStatut, setFilterStatut] = useState('Tous');
  const [page, setPage] = useState(1);

  const optionsStatut = useMemo<AppSelectOption[]>(() => {
    const unique = [
      ...new Set(items.map((d) => getStatutApprobationLabel(d.status))),
    ];
    return [
      { value: 'Tous', label: 'Tous' },
      ...unique.map((s) => ({ value: s, label: s })),
    ];
  }, [items]);

  const filteredData = useMemo(() => {
    return items.filter((d) => {
      const dateStr = (d.date ?? '').split('T')[0];
      const [y, m] = dateStr ? dateStr.split('-').map(Number) : [0, 0];
      const matchPeriode = y === annee && m - 1 === moisIndex;
      const matchSearch =
        searchQuery === '' ||
        d.employeename?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchType = filterType === 'Tous' || d.type === filterType;
      const matchStatut =
        filterStatut === 'Tous' ||
        getStatutApprobationLabel(d.status) === filterStatut;
      return matchPeriode && matchSearch && matchType && matchStatut;
    });
  }, [items, moisIndex, annee, searchQuery, filterType, filterStatut]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredData.length / ITEMS_PAR_PAGE)
  );
  const paginatedData = filteredData.slice(
    (page - 1) * ITEMS_PAR_PAGE,
    page * ITEMS_PAR_PAGE
  );

  function naviguerMois(direction: -1 | 1) {
    const next = moisIndex + direction;
    if (next < 0) {
      setMoisIndex(11);
      setAnnee((a) => a - 1);
    } else if (next > 11) {
      setMoisIndex(0);
      setAnnee((a) => a + 1);
    } else {
      setMoisIndex(next);
    }
    setPage(1);
  }

  const COLS = [
    'Agent',
    'Type',
    'Détail principal',
    'Date',
    'Statut',
    'Action',
  ];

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
        <h1
          style={{
            fontSize: '1.25rem',
            fontWeight: '700',
            color: '#1a2340',
            margin: '0 0 0.25rem',
          }}
        >
          Approbation des données
        </h1>
        <p style={{ fontSize: '0.8rem', color: '#6b7a99', margin: '0 0 2rem' }}>
          Contrôler et valider les RIA + Avis d&apos;Évènement envoyés.
        </p>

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
            className="flex-1 min-w-[220px]"
          />

          {/* Période */}
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}
          >
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: '600',
                color: '#6b7a99',
              }}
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
              }}
            >
              <button
                onClick={() => naviguerMois(-1)}
                style={{
                  padding: '0.5rem 0.6rem',
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: '#6b7a99',
                  display: 'flex',
                  alignItems: 'center',
                }}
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
                {MOIS[moisIndex]}
              </span>
              <button
                onClick={() => naviguerMois(1)}
                style={{
                  padding: '0.5rem 0.6rem',
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: '#6b7a99',
                  display: 'flex',
                  alignItems: 'center',
                }}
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
                value={annee}
                onChange={(e) => {
                  setAnnee(Number(e.target.value));
                  setPage(1);
                }}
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
                {ANNEES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <AppSelect
            label="Par Type"
            value={filterType}
            onValueChange={(v) => {
              setFilterType(v);
              setPage(1);
            }}
            options={OPTIONS_TYPE}
            triggerClassName="min-w-[180px]"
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
              {COLS.map((col) => (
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
              ))}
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
                      Chargement des données...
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
                    <CalendarX size={40} color="#cbd5e1" strokeWidth={1.5} />
                    <span
                      style={{
                        fontSize: '0.85rem',
                        color: '#94a3b8',
                        fontWeight: '500',
                      }}
                    >
                      Aucune donnée à approuver pour cette période.
                    </span>
                    <button
                      onClick={() => refetch()}
                      disabled={isFetching}
                      style={{
                        marginTop: '0.25rem',
                        padding: '0.4rem 1.1rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '6px',
                        background: '#fff',
                        fontSize: '0.8rem',
                        color: '#374660',
                        cursor: isFetching ? 'not-allowed' : 'pointer',
                        fontFamily: 'inherit',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        opacity: isFetching ? 0.6 : 1,
                      }}
                    >
                      <RefreshCw
                        size={13}
                        className={isFetching ? 'animate-spin' : ''}
                      />
                      {isFetching ? 'Chargement...' : 'Actualiser'}
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedData.map((item, i) => {
                const badgeStyle = getStatutApprobationStyle(item.status);
                const isLast = i === paginatedData.length - 1;
                const dateFormatted = item.date
                  ? item.date.split('T')[0].split('-').reverse().join('/')
                  : '—';
                return (
                  <tr
                    key={`${item.type}-${item.id}`}
                    style={{
                      borderBottom: isLast ? 'none' : '1px solid #f1f5f9',
                    }}
                  >
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <span
                        style={{
                          fontWeight: '700',
                          color: '#1a2340',
                          fontSize: '0.85rem',
                        }}
                      >
                        {item.employeename}
                      </span>
                    </td>
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.82rem',
                          fontWeight: '600',
                          color:
                            item.type === 'HEURES_SUP' ? '#1a3a6b' : '#7c3aed',
                          background:
                            item.type === 'HEURES_SUP' ? '#eff6ff' : '#f5f3ff',
                          padding: '0.25rem 0.65rem',
                          borderRadius: '12px',
                        }}
                      >
                        {TYPE_LABELS[item.type]}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                      }}
                    >
                      {item.detailprincipal}
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                      }}
                    >
                      {dateFormatted}
                    </td>
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <StatusBadge
                        label={getStatutApprobationLabel(item.status)}
                        badgeStyle={badgeStyle}
                      />
                    </td>
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <button
                        onClick={() => {
                          if (item.type === 'AVIS_EVENEMENT') {
                            router.push(
                              `/admin/dch/approbation/conges/${item.id}`
                            );
                          } else if (item.type === 'HEURES_SUP') {
                            router.push(
                              `/admin/dch/approbation/overtime/${item.id}`
                            );
                          }
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#64748b',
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
