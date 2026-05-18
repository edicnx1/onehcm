'use client';

import { X, Building2 } from 'lucide-react';
import type { ContributionRate } from '../types/referentiels.types';
import { partyLabel } from '../types/referentiels.types';

interface ReferentielDetailModalProps {
  item: ContributionRate | null;
  onClose: () => void;
  onEdit: () => void;
}

/* ── Ligne de détail ──────────────────────────────────────────── */
function DetailRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0', borderBottom: '1px solid #f8fafc' }}>
      <span style={{ fontSize: '0.78rem', color: '#6b7a99' }}>{label}</span>
      <span style={{ fontSize: '0.78rem', fontWeight: '600', color: accent ? '#1a3a6b' : '#1a2340' }}>
        {value}
      </span>
    </div>
  );
}

/* ── Badge statut ─────────────────────────────────────────────── */
function Badge({ active }: { active: boolean }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
      padding: '0.2rem 0.65rem', borderRadius: '20px', fontSize: '0.72rem', fontWeight: '600',
      background: active ? '#dcfce7' : '#fee2e2', color: active ? '#166534' : '#991b1b',
    }}>
      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: active ? '#22c55e' : '#ef4444', display: 'inline-block' }} />
      {active ? 'Actif' : 'Inactif'}
    </span>
  );
}

const fmtDate = (d?: string) => d ? new Date(d).toLocaleDateString('fr-FR') : '—';
const fmtPct = (n?: number) => n != null && n > 0 ? `${n} %` : '—';
const fmtAmount = (n?: number) => n != null && n > 0 ? `${n.toLocaleString('fr-FR')} FCFA` : '—';

export function ReferentielDetailModal({ item, onClose, onEdit }: ReferentielDetailModalProps) {
  if (!item) return null;

  const isActive = item.isActive !== false;
  const isMixte = item.party === 'MIXTE';

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.18)' }}
      >
        {/* ── En-tête ── */}
        <div style={{ padding: '1.75rem 2rem 1.25rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              <div style={{ width: '44px', height: '44px', background: '#e0e7ff', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Building2 size={20} color="#4f46e5" />
              </div>
              <div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#1a2340', margin: '0 0 0.2rem' }}>
                  {item.labelFr}
                </h2>
                <p style={{ fontSize: '0.75rem', color: '#6b7a99', margin: 0 }}>
                  {item.code} · {partyLabel(item.party)} · {fmtDate(item.effectiveFrom)}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <Badge active={isActive} />
              <button
                onClick={onClose}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', color: '#9aaccc' }}
              >
                <X size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* ── Corps ── */}
        <div style={{ padding: '1.5rem 2rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 2rem' }}>

          {/* IDENTIFICATION */}
          <div>
            <p style={{ fontSize: '0.65rem', fontWeight: '700', color: '#9aaccc', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
              Identification
            </p>
            <DetailRow label="Code règle" value={item.code} />
            <DetailRow label="Type" value={partyLabel(item.party)} />
            <DetailRow label="Entrée en vigueur" value={fmtDate(item.effectiveFrom)} />
            {item.effectiveTo && <DetailRow label="Fin de validité" value={fmtDate(item.effectiveTo)} />}
            <DetailRow label="Statut" value={isActive ? 'Actif' : 'Inactif'} />
          </div>

          {/* PARAMÈTRES DE CALCUL */}
          <div>
            <p style={{ fontSize: '0.65rem', fontWeight: '700', color: '#9aaccc', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
              Paramètre de calcul
            </p>
            {(item.party === 'SALARIE' || isMixte) && (
              <DetailRow label="Taux salarié" value={fmtPct(item.ratePct)} accent />
            )}
            {(item.party === 'EMPLOYEUR' || isMixte) && (
              <DetailRow label="Taux employeur" value={fmtPct(item.ratePct)} accent />
            )}
            <DetailRow label="Plafond mensuel" value={fmtAmount(item.capAmount)} />
            {item.baseFormulaCode && (
              <DetailRow label="Formule / Assiette" value={item.baseFormulaCode} />
            )}
          </div>
        </div>

        {/* FORMULE APPLIQUÉE (si disponible) */}
        {item.baseFormulaCode && (
          <div style={{ margin: '0 2rem 1.5rem', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '1rem' }}>
            <p style={{ fontSize: '0.65rem', fontWeight: '700', color: '#9aaccc', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
              Formule appliquée
            </p>
            <code style={{ fontSize: '0.78rem', color: '#374660', lineHeight: '1.6' }}>
              {item.baseFormulaCode}
            </code>
          </div>
        )}

        {/* ── Actions ── */}
        <div style={{ padding: '1rem 2rem 1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
          <button
            onClick={onClose}
            style={{ padding: '0.55rem 1.25rem', background: '#f1f5f9', border: 'none', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '600', color: '#374660', cursor: 'pointer' }}
          >
            Fermer
          </button>
          <button
            onClick={onEdit}
            style={{ padding: '0.55rem 1.5rem', background: '#1a3a6b', border: 'none', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '700', color: '#fff', cursor: 'pointer' }}
          >
            Modifier
          </button>
        </div>
      </div>
    </div>
  );
}
