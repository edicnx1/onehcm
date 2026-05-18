'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { FloatingInput, FloatingSelect } from '@/components/shared/FloatingInput';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhParamètresLégaux } from '@/domains/shared/api/generated/sirh/admin-sirh-paramètres-légaux/admin-sirh-paramètres-légaux';
import {
  INITIAL_REFERENTIEL_FORM,
  fromContribution,
  toContributionRequest,
  type ContributionRate,
  type ReferentielFormData,
} from '../types/referentiels.types';

const api = getAdminSirhParamètresLégaux(axiosInstance);

interface ReferentielsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editItem?: ContributionRate | null;
}

function Field({ label, id, value, onChange, required, type }: {
  label: string; id: keyof ReferentielFormData; value: string;
  onChange: (k: keyof ReferentielFormData, v: string) => void;
  required?: boolean; type?: string;
}) {
  return <FloatingInput label={label} value={value} required={required} type={type} onChange={(v) => onChange(id, v)} />;
}

function SelectField({ label, id, value, onChange, options, required }: {
  label: string; id: keyof ReferentielFormData; value: string;
  onChange: (k: keyof ReferentielFormData, v: string) => void;
  options: { value: string; label: string }[]; required?: boolean;
}) {
  return <FloatingSelect label={label} value={value} required={required} options={options} onChange={(v) => onChange(id, v)} />;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontSize: '0.65rem', fontWeight: '700', color: '#9aaccc', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '1.5rem 0 1rem' }}>
      {children}
    </p>
  );
}

const TYPE_REGLE_OPTIONS = [
  { value: 'SALARIE', label: 'Cotisation salariale' },
  { value: 'EMPLOYEUR', label: 'Cotisation patronale' },
  { value: 'MIXTE', label: 'Cotisation mixte' },
  { value: 'AUTRE', label: 'Autre' },
];

const PERIODICITE_OPTIONS = [
  { value: 'MENSUELLE', label: 'Mensuelle' },
  { value: 'TRIMESTRIELLE', label: 'Trimestrielle' },
  { value: 'ANNUELLE', label: 'Annuelle' },
];

const STATUT_OPTIONS = [
  { value: 'ACTIF', label: 'Actif' },
  { value: 'INACTIF', label: 'Inactif' },
];

const ASSIETTE_OPTIONS = [
  { value: '', label: '— Sélectionner —' },
  { value: 'SALAIRE_BRUT', label: 'Salaire brut' },
  { value: 'SALAIRE_BRUT_PLAFONNE', label: 'Salaire brut plafonné' },
  { value: 'SALAIRE_NET_IRPP', label: 'Salaire net imposable IRPP' },
  { value: 'SALAIRE_BASE', label: 'Salaire de base' },
];

export function ReferentielsModal({ isOpen, onClose, onSuccess, editItem }: ReferentielsModalProps) {
  const isEdit = !!editItem;
  const [form, setForm] = useState<ReferentielFormData>(INITIAL_REFERENTIEL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(editItem ? fromContribution(editItem) : INITIAL_REFERENTIEL_FORM);
    }
  }, [editItem, isOpen]);

  const handleChange = (key: keyof ReferentielFormData, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const toastId = toast.loading(isEdit ? 'Mise à jour…' : 'Création…');

    try {
      const payload = toContributionRequest(form);
      if (isEdit && editItem?.id) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { code, ...updatePayload } = payload;
        await api.putV1LegalParamsContributionsId(editItem.id, updatePayload);
        toast.success('Règle légale mise à jour.', { id: toastId });
      } else {
        await api.postV1LegalParamsContributions(payload);
        toast.success('Règle légale créée avec succès.', { id: toastId });
      }
      onSuccess();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 422) {
        toast.error('Données invalides. Vérifiez le formulaire.', { id: toastId });
      } else {
        toast.error(isEdit ? 'Erreur lors de la mise à jour.' : 'Erreur lors de la création.', { id: toastId });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '640px', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.18)' }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem 2rem', borderBottom: '1px solid #f1f5f9' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: '700', color: '#1a2340', margin: 0 }}>
            {isEdit ? 'Modifier la règle légale' : 'Ajouter une nouvelle règle légale'}
          </h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9aaccc' }}>
            <X size={20} />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} style={{ padding: '0.5rem 2rem 2rem' }}>
          {/* ── IDENTIFICATION ── */}
          <SectionTitle>Identification</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Code règle" id="code" value={form.code} onChange={handleChange} required />
            <Field label="Libellé" id="labelFr" value={form.labelFr} onChange={handleChange} required />
            <SelectField label="Organisme" id="organisme" value={form.organisme} onChange={handleChange}
              options={[
                { value: '', label: '— Sélectionner —' },
                { value: 'CNSS', label: 'CNSS Gabon' },
                { value: 'CNAMGS', label: 'CNAMGS' },
                { value: 'DGI', label: 'Direction Générale des Impôts' },
                { value: 'MTEPS', label: 'Ministère du Travail' },
                { value: 'SEEG', label: 'SEEG (Convention collective)' },
              ]}
              required
            />
            <SelectField label="Type de règle" id="typeRegle" value={form.typeRegle} onChange={handleChange} options={TYPE_REGLE_OPTIONS} required />
            <SelectField label="Périodicité" id="periodicite" value={form.periodicite} onChange={handleChange} options={PERIODICITE_OPTIONS} />
            <SelectField label="Statut" id="statut" value={form.statut} onChange={handleChange} options={STATUT_OPTIONS} />
          </div>

          {/* ── PARAMÈTRES DE CALCUL ── */}
          <SectionTitle>Paramètres de calcul</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Taux salarié (%)" id="tauxSalarie" value={form.tauxSalarie} onChange={handleChange} type="number" />
            <Field label="Taux employeur (%)" id="tauxEmployeur" value={form.tauxEmployeur} onChange={handleChange} type="number" />
            <Field label="Plafond mensuel (FCFA)" id="plafondMensuel" value={form.plafondMensuel} onChange={handleChange} type="number" />
            <SelectField label="Assiette" id="assiette" value={form.assiette} onChange={handleChange} options={ASSIETTE_OPTIONS} />
          </div>

          {/* ── CONFORMITÉ ── */}
          <SectionTitle>Conformité</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Field label="Texte de référence" id="texteReference" value={form.texteReference} onChange={handleChange} />
            <Field label="Date d'entrée en vigueur" id="effectiveFrom" value={form.effectiveFrom} onChange={handleChange} type="date" required />
            <Field label="Date de fin de validité" id="effectiveTo" value={form.effectiveTo} onChange={handleChange} type="date" />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid #f1f5f9' }}>
            <button
              type="button" onClick={onClose} disabled={isSubmitting}
              style={{ padding: '0.65rem 1.5rem', background: '#f1f5f9', border: 'none', borderRadius: '8px', fontSize: '0.85rem', fontWeight: '600', color: '#374660', cursor: 'pointer' }}
            >
              Annuler
            </button>
            <button
              type="submit" disabled={isSubmitting}
              style={{ padding: '0.65rem 2rem', background: '#1a3a6b', border: 'none', borderRadius: '8px', fontSize: '0.85rem', fontWeight: '700', color: '#fff', cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1 }}
            >
              {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
