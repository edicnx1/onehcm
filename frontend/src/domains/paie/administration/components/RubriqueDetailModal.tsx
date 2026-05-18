'use client';

import { X, CheckCircle2, XCircle, BookOpen, Tag, Calculator, FileText, ArrowUpDown, Printer } from 'lucide-react';
import type { PayrollItem } from '../types/rubriques.types';

interface Props {
  item: PayrollItem | null;
  onClose: () => void;
}

const CLASSIF_STYLES: Record<string, { bg: string; text: string; border: string; accent: string }> = {
  GAIN:       { bg: '#f0fdf4', text: '#166534', border: '#bbf7d0', accent: '#22c55e' },
  RETENUE:    { bg: '#fef2f2', text: '#991b1b', border: '#fecaca', accent: '#ef4444' },
  COTISATION: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe', accent: '#3b82f6' },
  CHARGE:     { bg: '#fffbeb', text: '#92400e', border: '#fde68a', accent: '#f59e0b' },
};

function InfoCard({ icon, label, value, mono = false }: {
  icon: React.ReactNode; label: string; value?: string | null; mono?: boolean;
}) {
  const isEmpty = !value?.trim();
  return (
    <div style={{ display: 'flex', gap: '0.875rem', alignItems: 'flex-start', padding: '0.875rem 1rem', background: '#fafbfc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
      <div style={{ flexShrink: 0, width: 32, height: 32, borderRadius: '8px', background: '#fff', border: '1px solid #e8edf5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7a99' }}>
        {icon}
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: '0.62rem', fontWeight: '700', color: '#9aaccc', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.2rem' }}>
          {label}
        </p>
        <p style={{ fontSize: '0.85rem', fontWeight: isEmpty ? '400' : '600', color: isEmpty ? '#c0ccdc' : '#1a2340', margin: 0, fontFamily: mono ? 'monospace' : 'inherit', wordBreak: 'break-word' }}>
          {isEmpty ? '—' : value}
        </p>
      </div>
    </div>
  );
}

export function RubriqueDetailModal({ item, onClose }: Props) {
  if (!item) return null;

  const key   = (item.classification ?? '').toUpperCase();
  const style = CLASSIF_STYLES[key] ?? { bg: '#f8fafc', text: '#374660', border: '#e2e8f0', accent: '#94a3b8' };

  const legacyStr = (item.legacyCodes ?? []).filter(Boolean).join('  ·  ');

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(2px)' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '600px', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 32px 80px rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column' }}
      >
        {/* ── Bandeau coloré selon la classification ─── */}
        <div style={{ background: style.bg, borderRadius: '20px 20px 0 0', padding: '1.5rem 1.75rem 1.25rem', borderBottom: `1px solid ${style.border}`, position: 'relative' }}>
          {/* Barre d'accent gauche */}
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '5px', background: style.accent, borderRadius: '20px 0 0 0' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {/* Badges ligne */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                {/* Code */}
                <span style={{ fontFamily: 'monospace', fontSize: '0.82rem', fontWeight: '800', color: '#1a3a6b', background: '#fff', padding: '0.2rem 0.65rem', borderRadius: '6px', border: '1px solid #bfdbfe', letterSpacing: '0.03em' }}>
                  {item.code}
                </span>
                {/* Classification */}
                <span style={{ fontSize: '0.7rem', fontWeight: '700', padding: '0.25rem 0.7rem', borderRadius: '20px', background: style.bg, color: style.text, border: `1px solid ${style.border}` }}>
                  {item.classification || '—'}
                </span>
                {/* Statut */}
                {item.isActive !== undefined && (
                  item.isActive
                    ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', fontWeight: '700', color: '#166534', background: '#dcfce7', padding: '0.25rem 0.65rem', borderRadius: '20px' }}>
                        <CheckCircle2 size={11} /> Actif
                      </span>
                    : <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', fontWeight: '700', color: '#991b1b', background: '#fee2e2', padding: '0.25rem 0.65rem', borderRadius: '20px' }}>
                        <XCircle size={11} /> Inactif
                      </span>
                )}
              </div>

              {/* Libellé principal */}
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#1a2340', margin: '0 0 0.15rem', letterSpacing: '-0.02em' }}>
                  {item.labelFr || '—'}
                </h2>
                {item.labelEn && (
                  <p style={{ fontSize: '0.8rem', color: '#6b7a99', margin: 0, fontStyle: 'italic' }}>
                    {item.labelEn}
                  </p>
                )}
              </div>
            </div>

            <button onClick={onClose}
              style={{ background: 'rgba(0,0,0,0.06)', border: 'none', cursor: 'pointer', padding: '0.4rem', borderRadius: '8px', color: '#6b7a99', flexShrink: 0, display: 'flex' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.12)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.06)')}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ── Corps ─────────────────────────────────────── */}
        <div style={{ padding: '1.5rem 1.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>

          {/* Ligne 1 : Section + Ordre */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <InfoCard icon={<Tag size={15} />}          label="Collège / Section"       value={item.section} />
            <InfoCard icon={<ArrowUpDown size={15} />}  label="Ordre d'affichage"       value={String(item.displayOrder ?? 0)} />
          </div>

          {/* Règle Métier */}
          <InfoCard icon={<BookOpen size={15} />}    label="Règle Métier (template)"    value={item.template} />

          {/* Code Formule */}
          <InfoCard icon={<Calculator size={15} />}  label="Code formule (formulaCode)" value={item.formulaCode} mono />

          {/* Références légales */}
          {legacyStr && (
            <InfoCard icon={<FileText size={15} />}  label="Références légales"         value={legacyStr} />
          )}

          {/* Codes legacy (liste si multiple) */}
          {!legacyStr && (
            <div style={{ display: 'flex', gap: '0.875rem', alignItems: 'center', padding: '0.875rem 1rem', background: '#fafbfc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
              <div style={{ flexShrink: 0, width: 32, height: 32, borderRadius: '8px', background: '#fff', border: '1px solid #e8edf5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7a99' }}>
                <FileText size={15} />
              </div>
              <div>
                <p style={{ fontSize: '0.62rem', fontWeight: '700', color: '#9aaccc', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.2rem' }}>Références légales</p>
                <p style={{ fontSize: '0.82rem', color: '#c0ccdc', margin: 0 }}>Aucune référence</p>
              </div>
            </div>
          )}

          {/* Impression bulletin */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '0.875rem 1rem', background: item.printOnPayslip ? '#f0fdf4' : '#f8fafc', borderRadius: '10px', border: `1px solid ${item.printOnPayslip ? '#bbf7d0' : '#f1f5f9'}` }}>
            <div style={{ flexShrink: 0, width: 32, height: 32, borderRadius: '8px', background: item.printOnPayslip ? '#dcfce7' : '#fff', border: '1px solid', borderColor: item.printOnPayslip ? '#bbf7d0' : '#e8edf5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: item.printOnPayslip ? '#22c55e' : '#94a3b8' }}>
              <Printer size={15} />
            </div>
            <div>
              <p style={{ fontSize: '0.62rem', fontWeight: '700', color: '#9aaccc', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.2rem' }}>Impression bulletin</p>
              <p style={{ fontSize: '0.85rem', fontWeight: '600', margin: 0, color: item.printOnPayslip ? '#166534' : '#6b7a99' }}>
                {item.printOnPayslip ? 'Imprimé sur le bulletin de paie' : 'Non imprimé sur le bulletin de paie'}
              </p>
            </div>
          </div>
        </div>

        {/* ── Footer ───────────────────────────────────── */}
        <div style={{ padding: '1rem 1.75rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end', background: '#fafbfc', borderRadius: '0 0 20px 20px' }}>
          <button onClick={onClose}
            style={{ padding: '0.65rem 1.75rem', fontSize: '0.82rem', fontWeight: '700', background: '#1a3a6b', border: 'none', borderRadius: '10px', color: '#fff', cursor: 'pointer' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#0f2650')}
            onMouseLeave={(e) => (e.currentTarget.style.background = '#1a3a6b')}
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
