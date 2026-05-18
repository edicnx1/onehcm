'use client';

import {
  AlertCircle,
  Download,
  Eye,
  FileX,
  MoreHorizontal,
  RefreshCw,
  X,
} from 'lucide-react';
import { ErrorState } from '@/components/shared';
import { useCallback, useState } from 'react';
import type { VirementBatch } from '../types/virement.types';
import { virementService } from '../services/virement.service';
import { VirementPreviewModal } from './VirementPreviewModal';

interface VirementsTableProps {
  virements: VirementBatch[];
  openDropdownIdx: number | null;
  onToggleDropdown: (idx: number) => void;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRefetch: () => void;
  error?: unknown;
}

const STATUT_LABELS: Record<string, string> = {
  ready: 'Prêt',
  transmitted: 'Transmis',
  pending: 'En attente',
  error: 'Erreur',
};

const STATUT_STYLES: Record<string, { background: string; color: string }> = {
  ready: { background: '#f0fdf4', color: '#16a34a' },
  transmitted: { background: '#eff6ff', color: '#2563eb' },
  pending: { background: '#fff7ed', color: '#ea580c' },
  error: { background: '#fef2f2', color: '#dc2626' },
};

function getStatutLabel(status: string): string {
  return STATUT_LABELS[status] ?? status;
}

function getStatutStyle(status: string): { background: string; color: string } {
  return STATUT_STYLES[status] ?? { background: '#f8fafc', color: '#64748b' };
}

function generateFilename(batch: VirementBatch): string {
  const period = batch.period_label.replace(/\s+/g, '_');
  return `Virement_${batch.bank_code}_${batch.file_format}_${period}.xml`;
}

function formatMontant(amount: number): string {
  return (
    new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0 }).format(
      amount
    ) + ' F'
  );
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function VirementsTable({
  virements,
  openDropdownIdx,
  onToggleDropdown,
  isLoading,
  isError,
  isFetching,
  onRefetch,
  error,
}: VirementsTableProps) {
  const [previewXmlContent, setPreviewXmlContent] = useState<string | null>(
    null
  );
  const [previewTitle, setPreviewTitle] = useState('');
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [loadingActionIdx, setLoadingActionIdx] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [errorTimer, setErrorTimer] = useState<ReturnType<
    typeof setTimeout
  > | null>(null);

  const showActionError = useCallback(
    (message: string) => {
      setActionError(message);
      if (errorTimer) clearTimeout(errorTimer);
      const t = setTimeout(() => setActionError(null), 5000);
      setErrorTimer(t);
    },
    [errorTimer]
  );

  async function handlePreview(batch: VirementBatch, idx: number) {
    const key = `preview-${idx}`;
    setLoadingActionIdx(key);
    setPreviewError(null);
    try {
      const xml = await virementService.previewXml(batch.id);
      setPreviewTitle(`Virement — ${batch.period_label}`);
      setPreviewXmlContent(xml);
    } catch {
      setPreviewError(
        "La prévisualisation n'est pas disponible pour le moment."
      );
      setPreviewTitle(`Virement — ${batch.period_label}`);
      setPreviewXmlContent('');
    } finally {
      setLoadingActionIdx(null);
    }
  }

  async function handleExportCsv(batch: VirementBatch, idx: number) {
    const key = `csv-${idx}`;
    setLoadingActionIdx(key);
    try {
      const blob = await virementService.exportCsv(batch.period_id);
      const filename = `Export_${batch.bank_code}_${batch.period_label.replace(/\s+/g, '_')}.csv`;
      downloadBlob(blob, filename);
    } catch {
      showActionError(
        "L'export CSV a échoué. Veuillez réessayer dans quelques instants."
      );
    } finally {
      setLoadingActionIdx(null);
    }
  }

  async function handleExportXml(batch: VirementBatch, idx: number) {
    const key = `xml-${idx}`;
    setLoadingActionIdx(key);
    try {
      const blob = await virementService.exportXml(batch.id);
      downloadBlob(blob, generateFilename(batch));
    } catch {
      showActionError(
        "L'export XML est temporairement indisponible. Veuillez réessayer dans quelques instants."
      );
    } finally {
      setLoadingActionIdx(null);
    }
  }

  const dropdownBtnStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 1rem',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    fontSize: '0.75rem',
    color: '#374660',
    textAlign: 'left' as const,
    width: '100%',
  };

  return (
    <>
      {actionError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.75rem 1.25rem',
            background: '#fef2f2',
            borderBottom: '1px solid #fecaca',
            fontSize: '0.82rem',
            color: '#dc2626',
          }}
        >
          <AlertCircle size={15} strokeWidth={2} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1 }}>{actionError}</span>
          <button
            onClick={() => setActionError(null)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#dc2626',
              display: 'flex',
              padding: 0,
            }}
            aria-label="Fermer"
          >
            <X size={15} />
          </button>
        </div>
      )}
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#1a3a6b' }}>
            {[
              'Fichiers',
              'Période',
              'Banque',
              'Montant',
              'Statut',
              'Action',
            ].map((col, i, arr) => (
              <th
                key={col}
                style={{
                  padding: '0.9rem 1.25rem',
                  textAlign: i === arr.length - 1 ? 'right' : 'left',
                  color: '#fff',
                  fontWeight: '600',
                  fontSize: '0.82rem',
                  whiteSpace: 'nowrap',
                  borderRadius:
                    i === 0
                      ? '9px 0 0 0'
                      : i === arr.length - 1
                        ? '0 9px 0 0'
                        : undefined,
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
              <td colSpan={6} style={{ padding: '3rem', textAlign: 'center' }}>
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
                    Chargement des fichiers de virement...
                  </span>
                </div>
              </td>
            </tr>
          ) : isError ? (
            <ErrorState
              error={error}
              onRetry={onRefetch}
              isFetching={isFetching}
              colSpan={6}
            />
          ) : virements.length === 0 ? (
            <tr>
              <td colSpan={6} style={{ padding: '3rem', textAlign: 'center' }}>
                <div
                  style={{
                    display: 'inline-flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <FileX size={40} color="#cbd5e1" strokeWidth={1.5} />
                  <span
                    style={{
                      fontSize: '0.85rem',
                      color: '#94a3b8',
                      fontWeight: '500',
                    }}
                  >
                    Aucun fichier de virement pour cette période.
                  </span>
                  <button
                    onClick={onRefetch}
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
            virements.map((batch, idx) => {
              const isLast = idx === virements.length - 1;
              const statutStyle = getStatutStyle(batch.status);
              const filename = generateFilename(batch);
              return (
                <tr
                  key={batch.id}
                  style={{
                    borderBottom: isLast ? 'none' : '1px solid #f1f5f9',
                  }}
                >
                  <td
                    style={{
                      padding: '0.9rem 1.25rem',
                      fontSize: '0.85rem',
                      fontWeight: '500',
                      color: '#6b7a99',
                    }}
                  >
                    {filename}
                  </td>
                  <td
                    style={{
                      padding: '0.9rem 1.25rem',
                      fontSize: '0.85rem',
                      color: '#374660',
                    }}
                  >
                    {batch.period_label}
                  </td>
                  <td
                    style={{
                      padding: '0.9rem 1.25rem',
                      fontSize: '0.85rem',
                      color: '#374660',
                      fontWeight: '600',
                    }}
                  >
                    {batch.bank_code}
                  </td>
                  <td
                    style={{
                      padding: '0.9rem 1.25rem',
                      fontSize: '0.85rem',
                      color: '#374660',
                    }}
                  >
                    {formatMontant(batch.total_amount)}
                  </td>
                  <td style={{ padding: '0.9rem 1.25rem' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        background: statutStyle.background,
                        color: statutStyle.color,
                        padding: '0.2rem 0.65rem',
                        borderRadius: '20px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                      }}
                    >
                      {getStatutLabel(batch.status)}
                    </span>
                  </td>
                  <td
                    style={{
                      padding: '0.9rem 1.25rem',
                      textAlign: 'right',
                      position: 'relative',
                    }}
                  >
                    <button
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#94a3b8',
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '0.25rem',
                        borderRadius: '4px',
                      }}
                      title="Options"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleDropdown(idx);
                      }}
                      aria-label="Actions"
                      aria-expanded={openDropdownIdx === idx}
                    >
                      <MoreHorizontal size={16} style={{ color: '#1a2340' }} />
                    </button>

                    {openDropdownIdx === idx && (
                      <div
                        style={{
                          position: 'absolute',
                          right: '1rem',
                          top: '2.5rem',
                          background: '#fff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '6px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                          zIndex: 50,
                          minWidth: '175px',
                          display: 'flex',
                          flexDirection: 'column',
                          padding: '0.25rem 0',
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          style={{
                            ...dropdownBtnStyle,
                            cursor:
                              loadingActionIdx === `preview-${idx}`
                                ? 'not-allowed'
                                : 'pointer',
                            opacity:
                              loadingActionIdx === `preview-${idx}` ? 0.6 : 1,
                          }}
                          disabled={loadingActionIdx === `preview-${idx}`}
                          onClick={() => handlePreview(batch, idx)}
                          onMouseOver={(e) =>
                            (e.currentTarget.style.background = '#f1f5f9')
                          }
                          onMouseOut={(e) =>
                            (e.currentTarget.style.background = 'transparent')
                          }
                        >
                          {loadingActionIdx === `preview-${idx}` ? (
                            <RefreshCw
                              size={14}
                              color="#6b7a99"
                              className="animate-spin"
                            />
                          ) : (
                            <Eye size={14} color="#6b7a99" />
                          )}
                          Prévisualiser
                        </button>

                        <button
                          style={{
                            ...dropdownBtnStyle,
                            cursor:
                              loadingActionIdx === `csv-${idx}`
                                ? 'not-allowed'
                                : 'pointer',
                            opacity:
                              loadingActionIdx === `csv-${idx}` ? 0.6 : 1,
                          }}
                          disabled={loadingActionIdx === `csv-${idx}`}
                          onClick={() => handleExportCsv(batch, idx)}
                          onMouseOver={(e) =>
                            (e.currentTarget.style.background = '#f1f5f9')
                          }
                          onMouseOut={(e) =>
                            (e.currentTarget.style.background = 'transparent')
                          }
                        >
                          {loadingActionIdx === `csv-${idx}` ? (
                            <RefreshCw
                              size={14}
                              color="#6b7a99"
                              className="animate-spin"
                            />
                          ) : (
                            <Download size={14} color="#6b7a99" />
                          )}
                          Exporter en CSV
                        </button>

                        <button
                          style={{
                            ...dropdownBtnStyle,
                            cursor:
                              loadingActionIdx === `xml-${idx}`
                                ? 'not-allowed'
                                : 'pointer',
                            opacity:
                              loadingActionIdx === `xml-${idx}` ? 0.6 : 1,
                          }}
                          disabled={loadingActionIdx === `xml-${idx}`}
                          onClick={() => handleExportXml(batch, idx)}
                          onMouseOver={(e) =>
                            (e.currentTarget.style.background = '#f1f5f9')
                          }
                          onMouseOut={(e) =>
                            (e.currentTarget.style.background = 'transparent')
                          }
                        >
                          {loadingActionIdx === `xml-${idx}` ? (
                            <RefreshCw
                              size={14}
                              color="#6b7a99"
                              className="animate-spin"
                            />
                          ) : (
                            <Download size={14} color="#6b7a99" />
                          )}
                          Exporter en XML
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {previewXmlContent !== null && (
        <VirementPreviewModal
          xmlContent={previewXmlContent}
          title={previewTitle}
          error={previewError}
          onClose={() => {
            setPreviewXmlContent(null);
            setPreviewError(null);
          }}
        />
      )}
    </>
  );
}
