'use client';

import {
  Dialog,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import type { DeclarationHSApi } from '@/domains/dch/overtime/types/heures-supplementaires.types';
import { useOvertimeDeclaration } from '@/domains/dch/overtime/hooks/useOvertimeDeclaration';
import { useOvertimeUpdate } from '@/domains/dch/overtime/hooks/useOvertimeUpdate';
import { FloatingField } from '@/components/shared';
import { cn } from '@/lib/utils';
import { Info, Loader2, RefreshCw, X } from 'lucide-react';
import { Dialog as RadixDialog } from 'radix-ui';
import { useState, useEffect } from 'react';

/* ── Props ─────────────────────────────────────────────────────────────── */

interface EditDeclarationHSModalProps {
  open: boolean;
  onClose: () => void;
  declaration: DeclarationHSApi;
}

/* ── Classes partagées ──────────────────────────────────────────────────── */

const INPUT_CLS =
  'h-[38px] text-[0.875rem] border-[#e2e8f0] text-[#1a2340] focus-visible:ring-0 focus-visible:border-[#1a3a6b]';

const ITEM_CLS =
  'focus:bg-[#1a3a6b] focus:text-white data-[state=checked]:text-[#1a3a6b] data-[state=checked]:font-semibold focus:data-[state=checked]:text-white';

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontSize: '0.9rem', fontWeight: '700', color: '#1a2340', margin: '0 0 1rem' }}>
      {children}
    </p>
  );
}

/* ── Composant principal ────────────────────────────────────────────────── */

export default function EditDeclarationHSModal({
  open,
  onClose,
  declaration,
}: EditDeclarationHSModalProps) {
  const [employeeId, setEmployeeId] = useState<number | null>(declaration.employeeid ?? null);
  const [workDate, setWorkDate] = useState(declaration.workdate ?? '');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [rateCode, setRateCode] = useState(declaration.ratecode ?? '');
  const [motif, setMotif] = useState(declaration.motif ?? '');
  const [agentOpen, setAgentOpen] = useState(false);
  const [typeOpen, setTypeOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setEmployeeId(declaration.employeeid ?? null);
      setWorkDate(declaration.workdate ?? '');
      setStartTime('');
      setEndTime('');
      setRateCode(declaration.ratecode ?? '');
      setMotif(declaration.motif ?? '');
    }
  }, [open, declaration]);

  const { employees, isLoadingEmployees, overtimeTypes, isLoadingTypes } =
    useOvertimeDeclaration();

  const { mutate: update, isPending: isUpdating, isError: isUpdateError } =
    useOvertimeUpdate(declaration.id, onClose);

  const isReady = !isLoadingEmployees && !isLoadingTypes;
  const canSubmit = !!employeeId && !!workDate && !!startTime && !!endTime && !!rateCode;

  function handleSubmit() {
    if (!canSubmit) return;
    update({
      employeeId,
      workDate,
      startTime,
      endTime,
      rateCode,
      motif,
    });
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
          <button
            onClick={onClose}
            disabled={isUpdating}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              background: 'transparent',
              border: 'none',
              cursor: isUpdating ? 'not-allowed' : 'pointer',
              color: '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.25rem',
              borderRadius: '4px',
            }}
            title="Fermer"
          >
            <X size={18} />
          </button>

          <DialogHeader>
            <DialogTitle
              style={{
                fontSize: '1.1rem',
                fontWeight: '700',
                color: '#1a2340',
                textAlign: 'center',
              }}
            >
              Modifier la déclaration
            </DialogTitle>
          </DialogHeader>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* ── Bannière API en attente ─────────────────────────────────── */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.6rem',
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '8px',
                padding: '0.75rem 1rem',
                fontSize: '0.82rem',
                color: '#1d4ed8',
                fontWeight: '500',
              }}
            >
              <Info size={14} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
              La sauvegarde sera disponible dès que la route API sera déployée.
            </div>

            {/* ── Erreur mutation ─────────────────────────────────────────── */}
            {isUpdateError && (
              <div style={{
                background: '#fef2f2', border: '1px solid #fecaca',
                borderRadius: '8px', padding: '0.6rem 1rem',
                fontSize: '0.82rem', color: '#dc2626', fontWeight: '500',
              }}>
                Une erreur est survenue. Veuillez réessayer.
              </div>
            )}

            {/* ── Agent assigné ──────────────────────────────────────────────── */}
            <div>
              <SectionTitle>Informations de base</SectionTitle>
              <FloatingField
                label="Agent assigné *"
                value={employeeId !== null ? String(employeeId) : ''}
                focused={agentOpen}
              >
                <Select
                  value={employeeId !== null ? String(employeeId) : ''}
                  onValueChange={(val) => setEmployeeId(Number(val))}
                  onOpenChange={setAgentOpen}
                  disabled={isLoadingEmployees || isUpdating}
                >
                  <SelectTrigger
                    className={cn(
                      'w-full h-[38px] border-[#e2e8f0] bg-white text-[#1a2340] text-[0.875rem] font-normal',
                      'focus-visible:ring-0 focus-visible:border-[#1a3a6b]',
                      '[&_svg:last-child]:transition-transform [&_svg:last-child]:duration-200',
                      !agentOpen && '[&_svg:last-child]:-rotate-90',
                    )}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    className="bg-white border border-[#e8edf5] shadow-lg rounded-md min-w-[var(--radix-select-trigger-width)] max-h-[220px]"
                  >
                    {!isReady ? (
                      <div className="flex justify-center py-3">
                        <Loader2 size={16} className="animate-spin text-[#6b7a99]" />
                      </div>
                    ) : employees.length === 0 ? (
                      <div style={{ padding: '0.75rem 1rem', fontSize: '0.82rem', color: '#94a3b8' }}>
                        Aucun agent disponible
                      </div>
                    ) : (
                      employees.map((emp) => (
                        <SelectItem key={emp.id} className={ITEM_CLS} value={String(emp.id)}>
                          {emp.nom} {emp.prenom}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </FloatingField>
            </div>

            {/* ── Date et heures ─────────────────────────────────────────────── */}
            <div>
              <SectionTitle>Date et heures de déclaration</SectionTitle>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <Input
                  type="date"
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                  disabled={isUpdating}
                  className={cn(INPUT_CLS, 'flex-[0_0_148px] text-[0.8rem]')}
                />
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  disabled={isUpdating}
                  className={cn(INPUT_CLS, 'flex-1 text-[0.8rem]')}
                />
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  disabled={isUpdating}
                  className={cn(INPUT_CLS, 'flex-1 text-[0.8rem]')}
                />
              </div>
            </div>

            {/* ── Type et motif ──────────────────────────────────────────────── */}
            <div>
              <SectionTitle>Détail de la déclaration</SectionTitle>
              <div className="flex flex-col gap-4">

                <FloatingField
                  label="Type d'heures *"
                  value={rateCode}
                  focused={typeOpen}
                >
                  <Select
                    value={rateCode}
                    onValueChange={setRateCode}
                    onOpenChange={setTypeOpen}
                    disabled={isLoadingTypes || isUpdating}
                  >
                    <SelectTrigger
                      className={cn(
                        'w-full h-[38px] border-[#e2e8f0] bg-white text-[#1a2340] text-[0.875rem] font-normal',
                        'focus-visible:ring-0 focus-visible:border-[#1a3a6b]',
                        '[&_svg:last-child]:transition-transform [&_svg:last-child]:duration-200',
                        !typeOpen && '[&_svg:last-child]:-rotate-90',
                      )}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      className="bg-white border border-[#e8edf5] shadow-lg rounded-md min-w-[var(--radix-select-trigger-width)]"
                    >
                      {isLoadingTypes ? (
                        <div className="flex justify-center py-3">
                          <Loader2 size={16} className="animate-spin text-[#6b7a99]" />
                        </div>
                      ) : (
                        overtimeTypes.map((t) => (
                          <SelectItem key={t.code} className={ITEM_CLS} value={t.code}>
                            {t.label}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </FloatingField>

                <FloatingField label="Motif (notification à l'agent)" value={motif} type="textarea">
                  <textarea
                    value={motif}
                    onChange={(e) => setMotif(e.target.value)}
                    rows={3}
                    disabled={isUpdating}
                    className="w-full rounded-md border border-[#e2e8f0] px-3 py-2 text-[0.875rem] text-[#1a2340] outline-none resize-none focus:border-[#1a3a6b] transition-colors"
                    style={{ fontFamily: 'inherit' }}
                  />
                </FloatingField>

              </div>
            </div>

          </div>

          {/* ── Footer ───────────────────────────────────────────────────────── */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem' }}>
            <button
              onClick={onClose}
              disabled={isUpdating}
              style={{
                padding: '0.65rem 1.75rem',
                border: 'none',
                borderRadius: '6px',
                background: '#e2e8f0',
                color: '#374660',
                fontWeight: '600',
                fontSize: '0.85rem',
                cursor: isUpdating ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
                opacity: isUpdating ? 0.6 : 1,
              }}
            >
              Annuler
            </button>
            <button
              onClick={handleSubmit}
              disabled={isUpdating || !canSubmit}
              title={!canSubmit ? 'Veuillez remplir tous les champs obligatoires' : undefined}
              style={{
                padding: '0.65rem 1.75rem',
                border: 'none',
                borderRadius: '6px',
                background: isUpdating || !canSubmit ? '#94a3b8' : '#1a3a6b',
                color: '#fff',
                fontWeight: '700',
                fontSize: '0.85rem',
                cursor: isUpdating || !canSubmit ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
                opacity: !canSubmit ? 0.5 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              {isUpdating
                ? <><RefreshCw size={13} className="animate-spin" /> Enregistrement...</>
                : 'Enregistrer les modifications'
              }
            </button>
          </div>
        </RadixDialog.Content>
      </DialogPortal>
    </Dialog>
  );
}
