'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import toast from 'react-hot-toast';

import { FloatingInput } from '@/components/shared/FloatingInput';
import { SearchableSelect } from './SearchableSelect';
import { useReferentiels } from '../hooks/useReferentiels';
import type { IntegrationPayload, PendingEmployee } from '../hooks/usePendingEmployes';

const STATUS_OPTIONS = [
  { value: 'active',    label: 'Actif' },
  { value: 'inactive',  label: 'Inactif' },
  { value: 'trial',     label: "Période d'essai" },
];

interface IntegrationEmployeModalProps {
  isOpen: boolean;
  employee: PendingEmployee | null;
  isGenerating: boolean;
  isIntegrating: boolean;
  onClose: () => void;
  onGenerateMatricule: () => Promise<string | null>;
  onSubmit: (id: number, payload: IntegrationPayload) => Promise<boolean>;
}

export function IntegrationEmployeModal({
  isOpen, employee, isGenerating, isIntegrating,
  onClose, onGenerateMatricule, onSubmit,
}: IntegrationEmployeModalProps) {
  const { roleOptions } = useReferentiels();

  const [form, setForm] = useState<IntegrationPayload>({
    matricule: '', role: '', status: 'active', email: '',
  });

  /* Réinitialise à chaque ouverture */
  /* Réinitialise le formulaire et génère automatiquement un matricule à l'ouverture */
  useEffect(() => {
    if (!isOpen || !employee) return;
    setForm({
      matricule: '',          // sera remplacé par la génération auto
      role: '',
      status: 'active',
      email: employee.email ?? '',
    });
    /* Génération automatique du matricule dès l'ouverture */
    void onGenerateMatricule().then((mat) => {
      if (mat) setForm((prev) => ({ ...prev, matricule: mat }));
    });
  }, [isOpen, employee]); // eslint-disable-line

  if (!isOpen || !employee) return null;

  const handleGenerate = async () => {
    const mat = await onGenerateMatricule();
    if (mat) setForm((prev) => ({ ...prev, matricule: mat }));
  };

  const SEEG_EMAIL_RE = /^[^\s@]+@seeg-gabon\.com$/i;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.matricule.trim()) {
      toast.error('Le matricule est requis.'); return;
    }
    if (!form.role) {
      toast.error('Le rôle est requis.'); return;
    }
    if (!form.email.trim()) {
      toast.error('L\'email SEEG est requis.'); return;
    }
    if (!SEEG_EMAIL_RE.test(form.email.trim())) {
      toast.error('Format invalide — utilisez xxxx@seeg-gabon.com'); return;
    }

    const cleanPayload: IntegrationPayload = {
      matricule: form.matricule.trim(),
      role:      form.role.trim(),
      status:    form.status || 'inactive',
      email:     form.email.trim(),
    };
    const ok = await onSubmit(employee.id, cleanPayload);
    if (ok) onClose();
  };

  const fullName = `${employee.prenom ?? ''} ${employee.nom ?? ''}`.trim();

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} onClick={onClose} />

      <div style={{
        position: 'relative', background: '#fff', borderRadius: '16px',
        width: '95vw', maxWidth: '520px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{ padding: '1.25rem 1.75rem', borderBottom: '1px solid #e8edf5', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: '700', color: '#1a2340', margin: 0 }}>
              Intégrer un employé
            </h2>
            <p style={{ fontSize: '0.72rem', color: '#6b7a99', margin: '0.25rem 0 0' }}>
              {fullName} — Matricule temporaire : <strong style={{ color: '#1a3a6b' }}>{employee.tempMatricule}</strong>
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7a99', display: 'flex', padding: '0.25rem' }}>
            <X size={20} />
          </button>
        </div>

        {/* Résumé employé */}
        <div style={{ padding: '1rem 1.75rem', background: '#f8fafc', borderBottom: '1px solid #e8edf5', display: 'flex', gap: '2rem', fontSize: '0.75rem', color: '#6b7a99' }}>
          {employee.contractType && (
            <div><span style={{ fontWeight: '600', color: '#374660' }}>Contrat&nbsp;:</span> {employee.contractType}</div>
          )}
          {employee.hireDate && (
            <div><span style={{ fontWeight: '600', color: '#374660' }}>Embauche&nbsp;:</span> {new Date(employee.hireDate).toLocaleDateString('fr-FR')}</div>
          )}
          <div>
            <span style={{ fontWeight: '600', color: '#374660' }}>Statut actuel&nbsp;:</span>&nbsp;
            <span style={{ background: '#fef3c7', color: '#92400e', padding: '0.15rem 0.5rem', borderRadius: '12px', fontWeight: '600', fontSize: '0.68rem' }}>
              {employee.status}
            </span>
          </div>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit}>
          <div style={{ padding: '1.5rem 1.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>

            {/* Matricule + bouton Générer */}
            <div style={{ position: 'relative' }}>
              <FloatingInput
                label="Matricule définitif"
                value={form.matricule}
                onChange={(v) => setForm((prev) => ({ ...prev, matricule: v }))}
                required
              />
              <button
                type="button"
                onClick={() => void handleGenerate()}
                disabled={isGenerating}
                style={{
                  position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                  display: 'flex', alignItems: 'center', gap: '0.3rem',
                  padding: '0.3rem 0.7rem', background: '#1a3a6b', color: '#fff',
                  border: 'none', borderRadius: '6px', fontSize: '0.7rem', fontWeight: '700',
                  cursor: isGenerating ? 'wait' : 'pointer', whiteSpace: 'nowrap',
                }}
              >
                <RefreshCw size={11} className={isGenerating ? 'animate-spin' : ''} />
                {isGenerating ? 'Génération…' : 'Générer'}
              </button>
            </div>

            {/* Email SEEG */}
            <div>
              <FloatingInput
                label="Email SEEG"
                value={form.email}
                onChange={(v) => setForm((prev) => ({ ...prev, email: v }))}
                placeholder="prenom.nom@seeg-gabon.com"
                required
              />
              <p style={{ fontSize: '0.68rem', color: '#9aaccc', margin: '-0.75rem 0 1rem 0.1rem' }}>
                Format requis&nbsp;: <strong style={{ color: '#1a3a6b' }}>xxxx@seeg-gabon.com</strong>
              </p>
            </div>

            {/* Rôle système */}
            <SearchableSelect
              label="Rôle système"
              value={form.role}
              onChange={(v) => setForm((prev) => ({ ...prev, role: v }))}
              options={roleOptions}
              required
            />

            {/* Statut */}
            <SearchableSelect
              label="Statut"
              value={form.status}
              onChange={(v) => setForm((prev) => ({ ...prev, status: v }))}
              options={STATUS_OPTIONS}
              required
            />
          </div>

          {/* Footer */}
          <div style={{
            padding: '1rem 1.75rem', borderTop: '1px solid #e8edf5',
            display: 'flex', justifyContent: 'flex-end', gap: '0.5rem',
            background: '#fafbfc',
          }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '0.5rem 1rem', border: '1px solid #d0d7e8', borderRadius: '8px', background: '#fff', fontSize: '0.8rem', color: '#374660', cursor: 'pointer', fontWeight: '600' }}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isIntegrating}
              style={{
                padding: '0.5rem 1.25rem', border: 'none', borderRadius: '8px',
                background: isIntegrating ? '#9aaccc' : '#1a3a6b', color: '#fff',
                fontSize: '0.8rem', fontWeight: '700', cursor: isIntegrating ? 'default' : 'pointer',
              }}
            >
              {isIntegrating ? 'Intégration…' : 'Intégrer l\'employé'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
