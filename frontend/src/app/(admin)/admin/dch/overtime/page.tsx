'use client';

import {
  getStatutHSLabel,
  getStatutHSStyle,
} from '@/domains/dch/overtime/types/heures-supplementaires.types';
import { useOvertimeList } from '@/domains/dch/overtime/hooks/useOvertimeList';
import { useOvertimeTypes } from '@/domains/dch/overtime/hooks/useOvertimeTypes';
import DeclarationHSModal from '@/domains/dch/overtime/components/DeclarationHSModal';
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
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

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

const ITEMS_PAR_PAGE = 10;

function formatHeures(h: number): string {
  const totalMin = Math.round(h * 60);
  const heures = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  return minutes === 0 ? `${heures}h` : `${heures}h ${minutes}min`;
}

export default function HeuresSupplementairesPage() {
  const router = useRouter();
  const {
    data: declarations = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useOvertimeList();
  const { data: overtimeTypes = [] } = useOvertimeTypes();

  const typeLabels = useMemo(() => {
    const map: Record<string, string> = {};
    overtimeTypes.forEach((t) => {
      map[t.code] = t.label;
    });
    return map;
  }, [overtimeTypes]);

  const [searchQuery, setSearchQuery] = useState('');
  const [moisIndex, setMoisIndex] = useState(() => new Date().getMonth());
  const [annee, setAnnee] = useState(() => new Date().getFullYear());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterStatut, setFilterStatut] = useState('Tous');
  const [page, setPage] = useState(1);

  const optionsStatut = useMemo<AppSelectOption[]>(() => {
    const seenLabels = new Set<string>();
    const options: AppSelectOption[] = [{ value: 'Tous', label: 'Tous' }];
    declarations.forEach((d) => {
      if (!d.status) return;
      const label = getStatutHSLabel(d.status);
      if (!seenLabels.has(label)) {
        seenLabels.add(label);
        options.push({ value: label, label });
      }
    });
    return options;
  }, [declarations]);

  const q = searchQuery.toLowerCase().trim();

  const filteredData = useMemo(() => {
    return declarations.filter((d) => {
      // Éviter le bug de timezone : new Date("YYYY-MM-DD") parse en UTC minuit
      // ce qui décale d'un mois en UTC+1. On extrait directement depuis la chaîne.
      const dateStr = (d.workdate ?? '').split('T')[0];
      const [y, m] = dateStr ? dateStr.split('-').map(Number) : [0, 0];
      const matchPeriode = q !== '' || (y === annee && m - 1 === moisIndex);
      const matchSearch =
        q === '' ||
        d.employeename?.toLowerCase().includes(q) ||
        (typeLabels[d.ratecode] ?? d.ratecode)?.toLowerCase().includes(q) ||
        getStatutHSLabel(d.status).toLowerCase().includes(q);
      const matchStatut =
        filterStatut === 'Tous' || getStatutHSLabel(d.status) === filterStatut;
      return matchPeriode && matchSearch && matchStatut;
    });
  }, [declarations, moisIndex, annee, q, filterStatut, typeLabels]);

  const resultExisteDansLesDonnees = useMemo(() => {
    if (q === '') return true;
    return declarations.some(
      (d) =>
        d.employeename?.toLowerCase().includes(q) ||
        (typeLabels[d.ratecode] ?? d.ratecode)?.toLowerCase().includes(q) ||
        getStatutHSLabel(d.status).toLowerCase().includes(q)
    );
  }, [declarations, q, typeLabels]);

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

  const ANNEES = Array.from({ length: 61 }, (_, i) => 1990 + i);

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
          Déclaration des heures supplémentaires
        </h1>
        <p style={{ fontSize: '0.8rem', color: '#6b7a99', margin: '0 0 2rem' }}>
          Déclarer les heures supplémentaires de vos agents.
        </p>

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
            label="Par statut"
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

      {/* ── Bouton action ─────────────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginBottom: '1.25rem',
        }}
      >
        <button
          onClick={() => setIsModalOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: '#1a3a6b',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '0.7rem 1.4rem',
            fontSize: '0.85rem',
            fontWeight: '700',
            cursor: 'pointer',
          }}
        >
          <Plus size={14} />
          Faire une déclaration
        </button>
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
              {[
                'Agent assigné',
                'Date de déclaration',
                'Heures',
                "Type d'heures",
                'Statut',
                'Action',
              ].map((col) => (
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
                      Chargement des déclarations...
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
                    {q !== '' && !resultExisteDansLesDonnees ? (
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
                          Aucun agent ou déclaration ne correspond à cette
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
                          Aucune déclaration pour &laquo;&nbsp;{searchQuery}
                          &nbsp;&raquo; avec ces filtres
                        </span>
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                          Essayez de modifier le statut ou la période
                          sélectionnée.
                        </span>
                      </>
                    ) : filterStatut !== 'Tous' ? (
                      <>
                        <span
                          style={{
                            fontSize: '0.85rem',
                            color: '#1a2340',
                            fontWeight: '600',
                          }}
                        >
                          Aucune déclaration ne correspond aux filtres
                          sélectionnés.
                        </span>
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                          Essayez de modifier le statut ou la période.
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
                        Aucune déclaration trouvée pour cette période.
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              paginatedData.map((decl, i) => {
                const badgeStyle = getStatutHSStyle(decl.status);
                const isLast = i === paginatedData.length - 1;
                return (
                  <tr
                    key={decl.id}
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
                        }}
                      >
                        {decl.employeename}
                      </div>
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                      }}
                    >
                      {decl.workdate
                        ? decl.workdate
                            .split('T')[0]
                            .split('-')
                            .reverse()
                            .join('/')
                        : '—'}
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                        fontWeight: '600',
                      }}
                    >
                      {decl.hours !== undefined
                        ? formatHeures(decl.hours)
                        : '—'}
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                      }}
                    >
                      {typeLabels[decl.ratecode] ?? decl.ratecode}
                    </td>
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <StatusBadge
                        label={getStatutHSLabel(decl.status)}
                        badgeStyle={badgeStyle}
                      />
                    </td>
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <button
                        onClick={() =>
                          router.push(`/admin/dch/overtime/${decl.id}`)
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

      <DeclarationHSModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={(workDate) => {
          const [y, m] = workDate.split('-').map(Number);
          setAnnee(y);
          setMoisIndex(m - 1);
          setPage(1);
        }}
      />
    </div>
  );
}
