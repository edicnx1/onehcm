'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import type { CompanyProfile } from '../types/entreprise.types';

interface EntrepriseRowProps {
  company: CompanyProfile;
  isExpanded: boolean;
  onToggle: (id: string | number) => void;
  onArchive: (id: string | number) => void;
}

type DetailRow = [string, string, ('link' | 'badge' | undefined)?];

export function EntrepriseRow({ company, isExpanded, onToggle, onArchive }: EntrepriseRowProps) {
  const router = useRouter();
  const [confirmArchive, setConfirmArchive] = useState(false);

  const rows: DetailRow[] = [
    ["Nom complet de l'entité", company.raisonSociale],
    ['Secteur d\'activité / Sigle', company.secteurActivite],
    ['N° RCCM', company.rccm],
    ['N° NIF / IFU', company.nif],
    ['Siège social / Adresse', company.siegeSocial],
    ['Représentant légal', company.representantLegal],
    ['Contact paie', company.telephone],
    ['Email', company.email, 'link'],
  ];

  const handleArchive = () => {
    if (!confirmArchive) {
      setConfirmArchive(true);
      return;
    }
    onArchive(company.id);
    setConfirmArchive(false);
  };

  return (
    <div className="ep-row">
      {/* En-tête accordéon */}
      <button
        className="ep-row-header"
        onClick={() => onToggle(company.id)}
        aria-expanded={isExpanded}
      >
        <div className="ep-row-logo">
          <Image
            src="/assets/images/logo/logo-seeg.png"
            alt="Logo SEEG"
            width={28}
            height={34}
            style={{ objectFit: 'contain' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        </div>
        <span className="ep-row-name">{company.raisonSociale}</span>
        {isExpanded
          ? <ChevronDown size={16} color="#6b7a99" />
          : <ChevronRight size={16} color="#6b7a99" />
        }
      </button>

      {/* Détails */}
      {isExpanded && (
        <div className="ep-details">
          <div className="ep-details-grid">
            {rows.map(([label, value, type]) => (
              <div key={label} className="ep-detail-row">
                <span className="ep-detail-label">{label} :</span>
                {type === 'link' && value ? (
                  <a href={`mailto:${value}`} className="ep-detail-link">{value}</a>
                ) : (
                  <span className="ep-detail-value">{value || '—'}</span>
                )}
              </div>
            ))}

            {/* Statut */}
            <div className="ep-detail-row">
              <span className="ep-detail-label">Statut :</span>
              <span className={`ep-badge ${company.isActive ? 'ep-badge--actif' : 'ep-badge--inactif'}`}>
                {company.isActive ? 'Actif' : 'Inactif'}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="ep-actions">
            <button
              className="ep-btn ep-btn--danger"
              onClick={handleArchive}
            >
              {confirmArchive ? 'Confirmer l\'archivage ?' : 'Archiver'}
            </button>
            {confirmArchive && (
              <button
                className="ep-btn ep-btn--cancel"
                onClick={() => setConfirmArchive(false)}
              >
                Annuler
              </button>
            )}
            <button
              className="ep-btn ep-btn--primary"
              onClick={() =>
                router.push(
                  `/admin/paie/administration/configuration/entreprises/creer?id=${company.id}`
                )
              }
            >
              Modifier
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
