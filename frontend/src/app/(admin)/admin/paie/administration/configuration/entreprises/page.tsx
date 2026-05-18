'use client';

import { EntrepriseRow } from '@/domains/paie/administration/components/EntrepriseRow';
import { useEntreprises } from '@/domains/paie/administration/hooks/useEntreprises';
import { Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';

export default function ProfilEntreprisePage() {
  const { companies, isLoading, error, expandedId, toggleExpanded, archiveCompany, refetch } =
    useEntreprises();

  return (
    <div className="db-page">
      {/* Header */}
      <div className="db-page-header">
        <div>
          <h1 className="db-page-title">Profil de l&apos;entreprise</h1>
          <p className="ep-page-subtitle">
            Informations et statut de toutes les entités de la SEEG
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button
            onClick={() => void refetch()}
            className="db-action-btn"
            aria-label="Rafraîchir"
            title="Rafraîchir"
          >
            <RefreshCw size={13} />
          </button>
          <Link
            href="/admin/paie/administration/configuration/entreprises/creer"
            className="db-action-btn db-action-btn--primary"
          >
            <Plus size={13} />
            Créer un profil
          </Link>
        </div>
      </div>

      {/* États */}
      {isLoading && (
        <div className="ep-card" style={{ textAlign: 'center', padding: '3rem', color: '#6b7a99' }}>
          Chargement des profils…
        </div>
      )}

      {error && !isLoading && (
        <div
          className="ep-card"
          style={{ textAlign: 'center', padding: '2rem', color: '#ef4444', fontSize: '0.85rem' }}
        >
          {error}
          <button
            onClick={() => void refetch()}
            style={{ display: 'block', margin: '0.75rem auto 0', color: '#1a3a6b', fontWeight: 600 }}
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Liste */}
      {!isLoading && !error && (
        <div className="ep-card">
          <p className="ep-card-heading">
            {companies.length === 0 ? 'Aucun profil enregistré' : `${companies.length} profil(s)`}
          </p>
          <div className="ep-list">
            {companies.map((company) => (
              <EntrepriseRow
                key={company.id}
                company={company}
                isExpanded={String(expandedId) === String(company.id)}
                onToggle={toggleExpanded}
                onArchive={archiveCompany}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
