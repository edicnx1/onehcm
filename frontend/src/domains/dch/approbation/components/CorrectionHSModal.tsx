'use client';

import {
  Dialog,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { FloatingField } from '@/components/shared';
import type { ApprobationOvertimeRaw } from '@/domains/dch/approbation/types/approbation.types';
import { cn } from '@/lib/utils';
import { RefreshCw, X } from 'lucide-react';
import { Dialog as RadixDialog } from 'radix-ui';
import { useState, useEffect } from 'react';

/* ── Props ─────────────────────────────────────────────────────────────── */

interface CorrectionHSModalProps {
  open: boolean;
  onClose: () => void;
  declaration: ApprobationOvertimeRaw;
  onSubmit: (heuresCorrigees: number, motif: string) => void;
  isPending: boolean;
  isError: boolean;
}

/* ── Helpers ────────────────────────────────────────────────────────────── */

const INPUT_CLS =
  'h-[38px] text-[0.875rem] border-[#e2e8f0] text-[#1a2340] focus-visible:ring-0 focus-visible:border-[#1a3a6b]';

function formatHeures(h: number): string {
  const totalMin = Math.round(h * 60);
  const heures = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  return minutes === 0 ? `${heures}h` : `${heures}h ${minutes}min`;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontSize: '0.9rem', fontWeight: '700', color: '#1a2340', margin: '0 0 1rem' }}>
      {children}
    </p>
  );
}

/* ── Composant principal ────────────────────────────────────────────────── */

export default function CorrectionHSModal({
  open,
  onClose,
  declaration,
  onSubmit,
  isPending,
  isError,
}: CorrectionHSModalProps) {
  const [heuresCorrigees, setHeuresCorrigees] = useState('');
  const [motif, setMotif] = useState('');

  useEffect(() => {
    if (open) {
      setHeuresCorrigees('');
      setMotif('');
    }
  }, [open]);

  const heuresCorrigeesNum = parseFloat(heuresCorrigees.replace(',', '.'));
  const canSubmit = !isNaN(heuresCorrigeesNum) && heuresCorrigeesNum > 0 && motif.trim().length > 0;

  function handleSubmit() {
    if (!canSubmit) return;
    onSubmit(heuresCorrigeesNum, motif.trim());
  }

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogPortal>
        <DialogOverlay className="bg-black/50" />
        <RadixDialog.Content
          className="fixed top-1/2 left-1/2 z-50 w-full -translate-x-1/2 -translate-y-1/2 focus:outline-none"
          style={{
            maxWidth: '520px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '1.75rem',
            background: '#ffffff',
            borderRadius: '10px',
            boxShadow: '0 8px 48px rgba(0,0,0,0.22)',
          }}
        >
          {/* ── Fermer ──────────────────────────────────────────────────── */}
          <button
            onClick={onClose}
            disabled={isPending}
            style={{
              position: 'absolute', top: '1rem', right: '1rem',
              background: 'transparent', border: 'none',
              cursor: isPending ? 'not-allowed' : 'pointer',
              color: '#94a3b8', display: 'flex', alignItems: 'center',
              justifyContent: 'center', padding: '0.25rem', borderRadius: '4px',
            }}
            title="Fermer"
          >
            <X size={18} />
          </button>

          {/* ── En-tête ─────────────────────────────────────────────────── */}
          <DialogHeader>
            <DialogTitle style={{ fontSize: '1.1rem', fontWeight: '700', color: '#1a2340', textAlign: 'center' }}>
              Correction de la déclaration - {declaration.employeeName}
            </DialogTitle>
            <p style={{ fontSize: '0.82rem', color: '#6b7a99', textAlign: 'center', marginTop: '0.3rem' }}>
              Modifiez les heures ci-dessous. Une fois validé, l&apos;employé et le chef de service seront notifiés de la correction.
            </p>
          </DialogHeader>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.25rem' }}>

            {/* ── Erreur mutation ─────────────────────────────────────────── */}
            {isError && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '0.6rem 1rem', fontSize: '0.82rem', color: '#dc2626', fontWeight: '500' }}>
                Une erreur est survenue. Veuillez réessayer.
              </div>
            )}

            {/* ── Correction des heures ───────────────────────────────────── */}
            <div>
              <SectionTitle>Correction des heures</SectionTitle>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>

                {/* Heures déclarées — readonly */}
                <FloatingField label="Heures déclarées" value={declaration.hours !== undefined ? formatHeures(declaration.hours) : '—'}>
                  <Input
                    value={declaration.hours !== undefined ? formatHeures(declaration.hours) : '—'}
                    readOnly
                    className={cn(INPUT_CLS, 'bg-[#f8fafc] cursor-default text-[#6b7a99]')}
                  />
                </FloatingField>

                {/* Heures signalées — annotation employé */}
                <FloatingField
                  label="Commentaire employé"
                  value={declaration.commentaireEmploye ? '...' : '—'}
                >
                  <Input
                    value={declaration.commentaireEmploye ?? '—'}
                    readOnly
                    className={cn(INPUT_CLS, 'bg-[#fff7ed] cursor-default text-[#c2410c] border-[#fed7aa]')}
                    title={declaration.commentaireEmploye ?? ''}
                  />
                </FloatingField>

                {/* Heures corrigées — saisie obligatoire */}
                <FloatingField label="Heures corrigées" value={heuresCorrigees}>
                  <Input
                    type="number"
                    min="0.5"
                    max="24"
                    step="0.5"
                    value={heuresCorrigees}
                    onChange={(e) => setHeuresCorrigees(e.target.value)}
                    disabled={isPending}
                    className={cn(INPUT_CLS, '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none')}
                  />
                </FloatingField>

              </div>
            </div>

            {/* ── Motif ───────────────────────────────────────────────────── */}
            <div>
              <FloatingField label="Motif de la déclaration *" value={motif} type="textarea">
                <textarea
                  value={motif}
                  onChange={(e) => setMotif(e.target.value)}
                  rows={4}
                  disabled={isPending}
                  className="w-full rounded-md border border-[#e2e8f0] px-3 py-2 text-[0.875rem] text-[#1a2340] outline-none resize-none focus:border-[#1a3a6b] transition-colors"
                  style={{ fontFamily: 'inherit' }}
                />
              </FloatingField>
            </div>

          </div>

          {/* ── Footer ───────────────────────────────────────────────────── */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem' }}>
            <button
              onClick={onClose}
              disabled={isPending}
              style={{
                padding: '0.65rem 1.75rem',
                border: 'none',
                borderRadius: '6px',
                background: '#e2e8f0',
                color: '#374660',
                fontWeight: '600',
                fontSize: '0.85rem',
                cursor: isPending ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
                opacity: isPending ? 0.6 : 1,
              }}
            >
              Annuler
            </button>
            <button
              onClick={handleSubmit}
              disabled={isPending || !canSubmit}
              title={!canSubmit ? 'Veuillez remplir tous les champs obligatoires' : undefined}
              style={{
                padding: '0.65rem 1.75rem',
                border: 'none',
                borderRadius: '6px',
                background: isPending || !canSubmit ? '#94a3b8' : '#1a3a6b',
                color: '#fff',
                fontWeight: '700',
                fontSize: '0.85rem',
                cursor: isPending || !canSubmit ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
                opacity: !canSubmit ? 0.5 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              {isPending
                ? <><RefreshCw size={13} className="animate-spin" /> Envoi...</>
                : 'Valider'
              }
            </button>
          </div>
        </RadixDialog.Content>
      </DialogPortal>
    </Dialog>
  );
}
