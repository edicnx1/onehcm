'use client';

import { Download } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { EntrepriseFormData, EntrepriseFormField } from '../types/entreprise.types';

interface EntrepriseFormProps {
  form: EntrepriseFormData;
  onChange: (key: keyof EntrepriseFormData, value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting?: boolean;
  mode?: 'create' | 'edit';
}

const FIELDS: EntrepriseFormField[] = [
  {
    key: 'raisonSociale',
    label: <>Nom complet de l&apos;entreprise <span className="text-red-500">*</span></>,
    required: true,
  },
  {
    key: 'secteurActivite',
    label: <>Secteur d&apos;activité / Sigle <span className="text-red-500">*</span></>,
    required: true,
  },
  {
    key: 'siegeSocial',
    label: <>Adresse complète / Siège social <span className="text-red-500">*</span></>,
    required: true,
  },
  {
    key: 'rccm',
    label: <>N° RCCM <span className="text-red-500">*</span></>,
    required: true,
  },
  { key: 'nif', label: 'N° NIF / IFU' },
  { key: 'representantLegal', label: 'Représentant légal' },
  { key: 'telephone', label: 'Téléphone / Contact paie' },
  { key: 'email', label: 'Email de contact', type: 'email' },
];

export function EntrepriseForm({
  form,
  onChange,
  onSubmit,
  isSubmitting = false,
  mode = 'create',
}: EntrepriseFormProps) {
  const router = useRouter();

  return (
    <form onSubmit={onSubmit} className="ep-form" style={{ gap: '2rem' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {FIELDS.map((f) => (
          <div key={f.key} className="ep-form-field floating-field">
            <input
              id={f.key}
              type={f.type ?? 'text'}
              placeholder=" "
              value={form[f.key]}
              onChange={(e) => onChange(f.key, e.target.value)}
              required={f.required}
              disabled={isSubmitting}
              className="ep-form-input floating-input"
            />
            <label htmlFor={f.key} className="floating-label">
              {f.label}
            </label>
          </div>
        ))}
      </div>

      {/* Importer */}
      <div style={{ marginTop: '0.5rem' }}>
        <button
          type="button"
          className="ep-btn ep-btn--primary"
          style={{ padding: '0.5rem 1rem', fontSize: '0.75rem', background: '#1a3a6b' }}
          disabled={isSubmitting}
        >
          <Download size={14} style={{ marginRight: '0.4rem' }} />
          Importer un fichier
        </button>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '1rem' }}>
        <button
          type="button"
          className="ep-btn ep-btn--cancel"
          style={{ background: '#e2e8f0' }}
          onClick={() => router.push('/admin/paie/administration/configuration/entreprises')}
          disabled={isSubmitting}
        >
          Annuler
        </button>
        <button
          type="submit"
          className="ep-btn ep-btn--primary"
          style={{ background: '#1a3a6b', opacity: isSubmitting ? 0.7 : 1 }}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Enregistrement…' : mode === 'create' ? 'Créer' : 'Modifier'}
        </button>
      </div>
    </form>
  );
}
