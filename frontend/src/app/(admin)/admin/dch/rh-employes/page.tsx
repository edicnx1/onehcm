'use client';

import { useMemo, useRef, useState } from 'react';
import {
  Eye,
  FileDown,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { useRhEmployees } from '@/domains/dch/approbation/hooks/useRhEmployees';
import CreerEmployeModal from '@/domains/dch/approbation/components/CreerEmployeModal';
import FicheEmployeModal from '@/domains/dch/approbation/components/FicheEmployeModal';
import { getStatusStyle } from '@/domains/dch/employees/types/employes.types';
import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhRéférentiels } from '@/domains/shared/api/generated/sirh/admin-sirh-référentiels/admin-sirh-référentiels';
import {
  AppSelect,
  type AppSelectOption,
  ErrorState,
  SearchInput,
  TablePagination,
} from '@/components/shared';
import type { RhEmployee } from '@/domains/dch/approbation/types/approbation.types';

const refApi = getAdminSirhRéférentiels(axiosInstance);

const ALL_CONTRATS = '__all_contrats__';
const ALL_STATUTS = '__all_statuts__';

/* Correspondance label FR normalisé → valeur brute API pour le filtre serveur */
const STATUS_REVERSE: Record<string, string> = {
  Actif: 'active',
  Inactif: 'inactive',
  "Période d'essai": 'trial',
  'En congé': 'on_leave',
  Suspendu: 'suspended',
  Licencié: 'terminated',
  Retraité: 'retired',
  'À compléter': 'incomplete',
};

const COLS = [
  'Matricule',
  'Nom(s)',
  'Prénom(s)',
  'Adresse mail',
  'Poste',
  'Type contrat',
  'Statut',
  'Action',
];

/* ── Menu 3 points ──────────────────────────────────────────────── */

interface RowMenuProps {
  emp: RhEmployee;
  onConsult: () => void;
  onEdit: () => void;
  onDownload: () => void;
}

function RowMenu({ onConsult, onEdit, onDownload }: RowMenuProps) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setMenuPos({
        top: rect.bottom + 4,
        right: window.innerWidth - rect.right,
      });
    }
    setOpen((v) => !v);
  };

  const btnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    width: '100%',
    padding: '0.65rem 1rem',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.8rem',
    color: '#374660',
    textAlign: 'left',
    borderBottom: '1px solid #f8fafc',
    fontFamily: 'inherit',
  };

  return (
    <div style={{ display: 'inline-block' }}>
      <button
        ref={btnRef}
        onClick={handleToggle}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: '0.25rem 0.4rem',
          color: '#6b7a99',
          borderRadius: '4px',
        }}
      >
        <MoreHorizontal size={16} />
      </button>

      {open && (
        <>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 40 }}
            onClick={close}
          />
          <div
            style={{
              position: 'fixed',
              top: menuPos.top,
              right: menuPos.right,
              zIndex: 50,
              background: '#fff',
              borderRadius: '10px',
              border: '1px solid #e8edf5',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              minWidth: '200px',
              overflow: 'hidden',
            }}
          >
            <button
              style={btnStyle}
              onClick={() => {
                onConsult();
                close();
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = '#f8fafc')
              }
              onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
            >
              <Eye size={13} /> Consulter la fiche
            </button>
            <button
              style={btnStyle}
              onClick={() => {
                onEdit();
                close();
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = '#f8fafc')
              }
              onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
            >
              <Pencil size={13} /> Modifier
            </button>
            <button
              style={{ ...btnStyle, borderBottom: 'none' }}
              onClick={() => {
                onDownload();
                close();
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = '#f8fafc')
              }
              onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
            >
              <FileDown size={13} /> Télécharger la fiche
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ── Page principale ────────────────────────────────────────────── */

export default function GestionEmployesCorrespondantPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [ficheEmpId, setFicheEmpId] = useState<number | null>(null);
  const [editEmpId, setEditEmpId] = useState<number | null>(null);

  const {
    employees,
    isLoading,
    isError,
    isFetching,
    error,
    pagination,
    filters,
    goToPage,
    handleSearch,
    handleFilterStatus,
    handleFilterContrat,
    refetch,
  } = useRhEmployees();

  /* Statuts dynamiques dérivés des données du tableau */
  const statutsOptions = useMemo<AppSelectOption[]>(() => {
    const unique = [...new Set(employees.map((e) => e.status).filter(Boolean))];
    return [
      { value: ALL_STATUTS, label: 'Tous' },
      ...unique.map((label) => ({
        value: STATUS_REVERSE[label] ?? label,
        label,
      })),
    ];
  }, [employees]);

  /* Types de contrat : référentiel complet, liste stable dès le premier chargement */
  const [contratFilter, setContratFilter] = useState(ALL_CONTRATS);

  const { data: contratsRaw } = useQuery({
    queryKey: ['referentiel', 'contract-types'],
    queryFn: async () => {
      const res = await refApi.getV1ReferentielsContractTypes();
      return (res as unknown as { data: unknown }).data;
    },
    staleTime: 10 * 60_000,
  });

  const contratsOptions = useMemo<AppSelectOption[]>(() => {
    const list: unknown[] = Array.isArray(contratsRaw)
      ? contratsRaw
      : Array.isArray((contratsRaw as Record<string, unknown>)?.items)
        ? ((contratsRaw as Record<string, unknown>).items as unknown[])
        : Array.isArray((contratsRaw as Record<string, unknown>)?.data)
          ? ((contratsRaw as Record<string, unknown>).data as unknown[])
          : [];
    const opts: AppSelectOption[] = [{ value: ALL_CONTRATS, label: 'Tous' }];
    (list as Record<string, unknown>[]).forEach((item) => {
      const id = String(item.id ?? '').trim();
      if (id) opts.push({ value: id, label: id });
    });
    return opts;
  }, [contratsRaw]);

  /* Téléchargement de la fiche signalétique */
  const downloadFiche = async (id: number) => {
    const toastId = toast.loading('Téléchargement…');
    try {
      const res = await axiosInstance.get(
        `/v1/rh/employees/${id}/fiche-signaletique/pdf`,
        {
          responseType: 'blob',
        }
      );
      const blob = new Blob([res.data as BlobPart], {
        type: 'application/pdf',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fiche-${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Fiche téléchargée.', { id: toastId });
    } catch {
      toast.error('Erreur lors du téléchargement.', { id: toastId });
    }
  };

  return (
    <div className="db-page">
      {/* ── En-tête & filtres ────────────────────────────────────────────── */}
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
          Gestion des employés
        </h1>
        <p style={{ fontSize: '0.8rem', color: '#6b7a99', margin: '0 0 2rem' }}>
          Consulter les fiches signalétiques des employés de votre région.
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
            value={filters.search}
            onChange={handleSearch}
            placeholder="Chercher un employé..."
            className="flex-1 min-w-[220px]"
          />
          <AppSelect
            label="Type contrat"
            value={contratFilter}
            onValueChange={(v) => {
              setContratFilter(v);
              handleFilterContrat(v === ALL_CONTRATS ? '' : v);
            }}
            options={contratsOptions}
            triggerClassName="min-w-[150px]"
          />
          <AppSelect
            label="Par Statut"
            value={filters.status || ALL_STATUTS}
            onValueChange={(v) =>
              handleFilterStatus(v === ALL_STATUTS ? '' : v)
            }
            options={statutsOptions}
            triggerClassName="min-w-[130px]"
          />
        </div>
      </div>

      {/* ── Bouton action ────────────────────────────────────────────────── */}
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
          Ajouter un employé
        </button>
      </div>

      {/* ── Tableau ──────────────────────────────────────────────────────── */}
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
                  colSpan={COLS.length}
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
                      Chargement des employés...
                    </span>
                  </div>
                </td>
              </tr>
            ) : isError ? (
              <ErrorState
                error={error}
                onRetry={refetch}
                isFetching={isFetching}
                colSpan={COLS.length}
              />
            ) : employees.length === 0 ? (
              <tr>
                <td
                  colSpan={COLS.length}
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
                    <Users size={40} color="#cbd5e1" strokeWidth={1.5} />
                    <span
                      style={{
                        fontSize: '0.85rem',
                        color: '#94a3b8',
                        fontWeight: '500',
                      }}
                    >
                      Aucun employé trouvé.
                    </span>
                    <button
                      onClick={() => refetch()}
                      style={{
                        marginTop: '0.25rem',
                        padding: '0.4rem 1.1rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '6px',
                        background: '#fff',
                        fontSize: '0.8rem',
                        color: '#374660',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                      }}
                    >
                      <RefreshCw size={13} />
                      Actualiser
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              employees.map((emp, i) => {
                const badgeStyle = getStatusStyle(emp.status);
                const isLast = i === employees.length - 1;
                return (
                  <tr
                    key={emp.id}
                    style={{
                      borderBottom: isLast ? 'none' : '1px solid #f1f5f9',
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = '#f8fafc')
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = '#fff')
                    }
                  >
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontWeight: '700',
                        color: '#1a2340',
                        fontSize: '0.85rem',
                        fontFamily: 'monospace',
                      }}
                    >
                      {emp.matricule}
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        color: '#1a2340',
                      }}
                    >
                      {emp.nom}
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                      }}
                    >
                      {emp.prenom}
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.75rem',
                        color: '#6b7a99',
                        maxWidth: '180px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {emp.email ?? '—'}
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                      }}
                    >
                      {emp.poste ?? '—'}
                    </td>
                    <td
                      style={{
                        padding: '0.9rem 1.25rem',
                        fontSize: '0.85rem',
                        color: '#374660',
                      }}
                    >
                      {emp.typecontrat ?? '—'}
                    </td>
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.2rem 0.65rem',
                          borderRadius: '20px',
                          fontSize: '0.72rem',
                          fontWeight: '700',
                          ...badgeStyle,
                        }}
                      >
                        {emp.status}
                      </span>
                    </td>
                    <td
                      style={{ padding: '0.9rem 1.25rem', textAlign: 'center' }}
                    >
                      <RowMenu
                        emp={emp}
                        onConsult={() => setFicheEmpId(emp.id)}
                        onEdit={() => setEditEmpId(emp.id)}
                        onDownload={() => {
                          void downloadFiche(emp.id);
                        }}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ──────────────────────────────────────────────────── */}
      <TablePagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={goToPage}
      />

      {/* ── Modal création employé ────────────────────────────────────── */}
      <CreerEmployeModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          void refetch();
        }}
      />

      {/* ── Modal consultation fiche ──────────────────────────────────── */}
      {ficheEmpId !== null && (
        <FicheEmployeModal
          open={ficheEmpId !== null}
          employeeId={ficheEmpId}
          onClose={() => setFicheEmpId(null)}
        />
      )}

      {/* ── Modal modification employé ────────────────────────────────── */}
      {editEmpId !== null && (
        <CreerEmployeModal
          open={editEmpId !== null}
          mode="edit"
          employeeId={editEmpId}
          onClose={() => setEditEmpId(null)}
          onSuccess={() => {
            setEditEmpId(null);
            void refetch();
          }}
        />
      )}
    </div>
  );
}
