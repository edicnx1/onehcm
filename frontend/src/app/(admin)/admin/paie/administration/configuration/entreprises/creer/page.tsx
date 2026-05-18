'use client';

import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { EntrepriseForm } from '@/domains/paie/administration/components/EntrepriseForm';
import { useEntrepriseForm } from '@/domains/paie/administration/hooks/useEntrepriseForm';

export default function CreerEntreprisePage() {
  const router = useRouter();
  const { form, isSubmitting, handleChange, handleSubmit } = useEntrepriseForm({ mode: 'create' });

  return (
    <div className="db-page" style={{ alignItems: 'center' }}>
      <div style={{ position: 'relative', width: '100%', maxWidth: '600px', padding: '1rem' }}>

        {/* Retour */}
        <button
          onClick={() => router.push('/admin/paie/administration/configuration/entreprises')}
          style={{
            position: 'absolute',
            left: 0,
            top: '1.5rem',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: '#1a2340',
            display: 'flex',
            alignItems: 'center',
          }}
          aria-label="Retour"
        >
          <ArrowLeft size={20} />
        </button>

        {/* En-tête */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#1a2340', margin: '0 0 0.2rem' }}>
            Ajouter un profil entreprise
          </h1>
          <p style={{ fontSize: '0.75rem', color: '#9aaccc', margin: 0 }}>
            Renseignez vos informations en toutes sécurité.
          </p>
        </div>

        <EntrepriseForm
          form={form}
          onChange={handleChange}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          mode="create"
        />
      </div>
    </div>
  );
}
