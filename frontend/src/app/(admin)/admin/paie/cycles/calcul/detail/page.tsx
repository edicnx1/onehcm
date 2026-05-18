'use client';

import { CalculDocumentsCard } from '@/domains/paie/cycles/components/CalculDocumentsCard';
import { CalculInfoCard } from '@/domains/paie/cycles/components/CalculInfoCard';
import { CalculResumeCard } from '@/domains/paie/cycles/components/CalculResumeCard';
import {
  MOCK_CALCUL_DOCUMENTS,
  MOCK_CALCUL_INFO,
  MOCK_CALCUL_RESUME,
} from '@/domains/paie/cycles/types/calcul.types';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function CalculDetailPage() {
  return (
    <div className="db-page" style={{ position: 'relative' }}>
      <div style={{ marginBottom: '2rem' }}>
        <Link
          href="/dashboard/calcul"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: '#6b7a99',
            textDecoration: 'none',
            fontSize: '0.85rem',
            fontWeight: '600',
            marginBottom: '1rem',
          }}
        >
          <ArrowLeft size={16} /> Retour
        </Link>
        <h1
          style={{
            fontSize: '1.25rem',
            fontWeight: '700',
            color: '#1a2340',
            margin: '0 0 0.25rem',
          }}
        >
          Détail du calcul – Novembre 2025
        </h1>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '1.5rem',
          marginBottom: '1.5rem',
        }}
      >
        <CalculInfoCard info={MOCK_CALCUL_INFO} />
        <CalculResumeCard resume={MOCK_CALCUL_RESUME} />
      </div>

      <CalculDocumentsCard documents={MOCK_CALCUL_DOCUMENTS} />

      <div>
        <button
          className="ep-btn ep-btn--primary"
          style={{ background: '#173F7A' }}
        >
          Télécharger le rapport complet{' '}
          <span
            style={{
              fontSize: '0.6rem',
              marginLeft: '0.25rem',
              color: '#94a3b8',
            }}
          >
            (PDF)
          </span>
        </button>
      </div>
    </div>
  );
}
