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
import { FormDeclarationHS } from '@/domains/dch/overtime/types/heures-supplementaires.types';
import { useOvertimeDeclaration } from '@/domains/dch/overtime/hooks/useOvertimeDeclaration';
import { FloatingField } from '@/components/shared';
import { cn } from '@/lib/utils';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { Dialog as RadixDialog } from 'radix-ui';
import React, { useState } from 'react';

/* ── Props ─────────────────────────────────────────────────────────────── */

interface DeclarationHSModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (workDate: string) => void;
}

/* ── Classes partagées ──────────────────────────────────────────────────── */

const INPUT_CLS =
  'h-[38px] text-[0.875rem] border-[#e2e8f0] text-[#1a2340] focus-visible:ring-0 focus-visible:border-[#1a3a6b]';

const ITEM_CLS =
  'focus:bg-[#1a3a6b] focus:text-white data-[state=checked]:text-[#1a3a6b] data-[state=checked]:font-semibold focus:data-[state=checked]:text-white';

const FORM_VIDE: FormDeclarationHS = {
  employeeId: null,
  workDate: '',
  startTime: '',
  endTime: '',
  rateCode: '',
  motif: '',
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontSize: '0.9rem',
        fontWeight: '700',
        color: '#1a2340',
        margin: '0 0 1rem',
      }}
    >
      {children}
    </p>
  );
}

/* ── Composant principal ────────────────────────────────────────────────── */

export default function DeclarationHSModal({
  open,
  onClose,
  onCreated,
}: DeclarationHSModalProps) {
  const [form, setForm] = useState<FormDeclarationHS>(FORM_VIDE);
  const [agentOpen, setAgentOpen] = useState(false);
  const [typeOpen, setTypeOpen] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [savedWorkDate, setSavedWorkDate] = useState('');

  function handleClose() {
    setForm(FORM_VIDE);
    setIsSuccess(false);
    setSavedWorkDate('');
    onClose();
  }

  function handleSuccess() {
    setSavedWorkDate(form.workDate);
    setForm(FORM_VIDE);
    setIsSuccess(true);
  }

  function handleCloseSuccess() {
    onCreated?.(savedWorkDate);
    setIsSuccess(false);
    setSavedWorkDate('');
    onClose();
  }

  const {
    employees,
    isLoadingEmployees,
    overtimeTypes,
    isLoadingTypes,
    mutation,
    apiErrorMessage,
  } = useOvertimeDeclaration(handleSuccess);

  function setField<K extends keyof FormDeclarationHS>(
    key: K,
    value: FormDeclarationHS[K]
  ) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleSubmit() {
    if (
      !form.employeeId ||
      !form.workDate ||
      !form.startTime ||
      !form.endTime ||
      !form.rateCode
    ) {
      return;
    }
    mutation.mutate(form);
  }

  const isSubmitting = mutation.isPending;
  const isReady = !isLoadingEmployees && !isLoadingTypes;

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogPortal>
        <DialogOverlay className="bg-black/50" />
        <RadixDialog.Content
          aria-describedby={undefined}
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
          {/* ── Écran de succès ───────────────────────────────────────────── */}
          {isSuccess ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2.5rem 1.5rem',
                gap: '1.25rem',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  background:
                    'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircle2 size={38} color="#16a34a" strokeWidth={1.8} />
              </div>
              <div>
                <p
                  style={{
                    fontSize: '1.15rem',
                    fontWeight: '800',
                    color: '#1a2340',
                    margin: '0 0 0.4rem',
                  }}
                >
                  Déclaration créée avec succès !
                </p>
                <p style={{ fontSize: '0.85rem', color: '#6b7a99', margin: 0 }}>
                  La déclaration a bien été enregistrée.
                </p>
              </div>
              <button
                onClick={handleCloseSuccess}
                style={{
                  marginTop: '0.5rem',
                  padding: '0.65rem 2rem',
                  border: 'none',
                  borderRadius: '8px',
                  background: '#1a3a6b',
                  color: '#fff',
                  fontWeight: '700',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                Fermer
              </button>
            </div>
          ) : (
            <>
              <button
                onClick={handleClose}
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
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
                  Ajouter une déclaration
                </DialogTitle>
              </DialogHeader>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.5rem',
                }}
              >
                {/* ── Agent assigné ──────────────────────────────────────────────── */}
                <div>
                  <SectionTitle>Informations de base</SectionTitle>
                  <FloatingField
                    label="Agent assigné *"
                    value={
                      form.employeeId !== null ? String(form.employeeId) : ''
                    }
                    focused={agentOpen}
                  >
                    <Select
                      value={
                        form.employeeId !== null ? String(form.employeeId) : ''
                      }
                      onValueChange={(val) =>
                        setField('employeeId', Number(val))
                      }
                      onOpenChange={setAgentOpen}
                      disabled={isLoadingEmployees}
                    >
                      <SelectTrigger
                        className={cn(
                          'w-full h-[38px] border-[#e2e8f0] bg-white text-[#1a2340] text-[0.875rem] font-normal',
                          'focus-visible:ring-0 focus-visible:border-[#1a3a6b]',
                          '[&_svg:last-child]:transition-transform [&_svg:last-child]:duration-200',
                          !agentOpen && '[&_svg:last-child]:-rotate-90'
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
                            <Loader2
                              size={16}
                              className="animate-spin text-[#6b7a99]"
                            />
                          </div>
                        ) : employees.length === 0 ? (
                          <div
                            style={{
                              padding: '0.75rem 1rem',
                              fontSize: '0.82rem',
                              color: '#94a3b8',
                            }}
                          >
                            Aucun agent disponible
                          </div>
                        ) : (
                          employees.map((emp) => (
                            <SelectItem
                              key={emp.id}
                              className={ITEM_CLS}
                              value={String(emp.id)}
                            >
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
                  <div
                    style={{
                      display: 'flex',
                      gap: '0.5rem',
                      alignItems: 'center',
                    }}
                  >
                    <Input
                      type="date"
                      value={form.workDate}
                      onChange={(e) => setField('workDate', e.target.value)}
                      className={cn(
                        INPUT_CLS,
                        'flex-[0_0_148px] text-[0.8rem]'
                      )}
                    />
                    <Input
                      type="time"
                      value={form.startTime}
                      onChange={(e) => setField('startTime', e.target.value)}
                      className={cn(INPUT_CLS, 'flex-1 text-[0.8rem]')}
                    />
                    <Input
                      type="time"
                      value={form.endTime}
                      onChange={(e) => setField('endTime', e.target.value)}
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
                      value={form.rateCode}
                      focused={typeOpen}
                    >
                      <Select
                        value={form.rateCode}
                        onValueChange={(val) => setField('rateCode', val)}
                        onOpenChange={setTypeOpen}
                        disabled={isLoadingTypes}
                      >
                        <SelectTrigger
                          className={cn(
                            'w-full h-[38px] border-[#e2e8f0] bg-white text-[#1a2340] text-[0.875rem] font-normal',
                            'focus-visible:ring-0 focus-visible:border-[#1a3a6b]',
                            '[&_svg:last-child]:transition-transform [&_svg:last-child]:duration-200',
                            !typeOpen && '[&_svg:last-child]:-rotate-90'
                          )}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent
                          position="popper"
                          className="bg-white border border-[#e8edf5] shadow-lg rounded-md min-w-[var(--radix-select-trigger-width)]"
                        >
                          {!isReady ? (
                            <div className="flex justify-center py-3">
                              <Loader2
                                size={16}
                                className="animate-spin text-[#6b7a99]"
                              />
                            </div>
                          ) : overtimeTypes.length === 0 ? (
                            <div
                              style={{
                                padding: '0.75rem 1rem',
                                fontSize: '0.82rem',
                                color: '#94a3b8',
                              }}
                            >
                              Aucun type disponible
                            </div>
                          ) : (
                            overtimeTypes.map((t) => (
                              <SelectItem
                                key={t.code}
                                className={ITEM_CLS}
                                value={t.code}
                              >
                                {t.label}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </FloatingField>

                    <FloatingField
                      label="Motif (notification à l'agent)"
                      value={form.motif}
                      type="textarea"
                    >
                      <textarea
                        value={form.motif}
                        onChange={(e) => setField('motif', e.target.value)}
                        rows={3}
                        className="w-full rounded-md border border-[#e2e8f0] px-3 py-2 text-[0.875rem] text-[#1a2340] outline-none resize-none focus:border-[#1a3a6b] transition-colors"
                        style={{ fontFamily: 'inherit' }}
                      />
                    </FloatingField>
                  </div>
                </div>

                {/* Erreur mutation */}
                {mutation.isError && (
                  <p
                    style={{
                      fontSize: '0.8rem',
                      color: '#ef4444',
                      textAlign: 'center',
                    }}
                  >
                    {typeof apiErrorMessage === 'string'
                      ? apiErrorMessage
                      : 'Une erreur est survenue. Veuillez réessayer.'}
                  </p>
                )}
              </div>

              {/* ── Footer ───────────────────────────────────────────────────────── */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: '1.5rem',
                }}
              >
                <button
                  onClick={handleClose}
                  disabled={isSubmitting}
                  style={{
                    padding: '0.65rem 1.75rem',
                    border: 'none',
                    borderRadius: '6px',
                    background: '#e2e8f0',
                    color: '#374660',
                    fontWeight: '600',
                    fontSize: '0.85rem',
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    fontFamily: 'inherit',
                    opacity: isSubmitting ? 0.6 : 1,
                  }}
                >
                  Annuler
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={
                    isSubmitting ||
                    !form.employeeId ||
                    !form.workDate ||
                    !form.startTime ||
                    !form.endTime ||
                    !form.rateCode
                  }
                  style={{
                    padding: '0.65rem 1.75rem',
                    border: 'none',
                    borderRadius: '6px',
                    background: '#1a3a6b',
                    color: '#fff',
                    fontWeight: '700',
                    fontSize: '0.85rem',
                    cursor:
                      isSubmitting ||
                      !form.employeeId ||
                      !form.workDate ||
                      !form.startTime ||
                      !form.endTime ||
                      !form.rateCode
                        ? 'not-allowed'
                        : 'pointer',
                    fontFamily: 'inherit',
                    opacity:
                      !form.employeeId ||
                      !form.workDate ||
                      !form.startTime ||
                      !form.endTime ||
                      !form.rateCode
                        ? 0.5
                        : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  {isSubmitting && (
                    <Loader2 size={14} className="animate-spin" />
                  )}
                  Déclarer
                </button>
              </div>
            </>
          )}
        </RadixDialog.Content>
      </DialogPortal>
    </Dialog>
  );
}
