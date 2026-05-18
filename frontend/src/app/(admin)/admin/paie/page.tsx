'use client';

import { AccesRapideList } from '@/domains/paie/components/AccesRapideList';
import { ActeursProgressList } from '@/domains/paie/components/ActeursProgressList';
import { ActivitiesList } from '@/domains/paie/components/ActivitiesList';
import { AlertesList } from '@/domains/paie/components/AlertesList';
import { JalonsTimeline } from '@/domains/paie/components/JalonsTimeline';
import { KpiCard } from '@/domains/paie/components/KpiCard';
import {
  MOCK_ADMIN_KPI_CARDS,
  MOCK_KPI_CARDS,
} from '@/domains/paie/types/dashboard.types';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { UserRole } from '@/domains/shared/auth/types/auth.types';

export default function DashboardPage() {
  const { currentRole } = useAuthStore();
  const activeProfile = currentRole === UserRole.GESTIONNAIRE_PAIE ? 'GESTIONNAIRE PAIE' : 'ADMIN SIRH';

  // ────────────────────────────────────────────────────────────────────────
  // TABLEAU DE BORD - GESTIONNAIRE PAIE
  // ────────────────────────────────────────────────────────────────────────
  if (activeProfile === 'GESTIONNAIRE PAIE') {
    return (
      <div className="db-page">
        <h1
          style={{
            fontSize: '1.25rem',
            fontWeight: '700',
            color: '#1a2340',
            margin: '0 0 1.5rem',
          }}
        >
          Tableau de bord
        </h1>

        {/* Banner Cycle */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#fff',
            border: '1px solid #e8edf5',
            borderRadius: '10px',
            padding: '1rem 1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ color: '#ef4444', fontWeight: '700' }}>
              CNXOne Paie
            </span>
            <span style={{ color: '#173F7A', fontWeight: '600' }}>
              SEEG - Cycle Novembre 2025
            </span>
          </div>
          <div
            style={{
              background: '#dcfce7',
              color: '#166534',
              padding: '0.4rem 1rem',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: '700',
            }}
          >
            OUVERT
          </div>
        </div>

        {/* KPI Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr 1fr',
            gap: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          {MOCK_KPI_CARDS.map((kpi, i) => (
            <KpiCard key={i} kpi={kpi} />
          ))}
        </div>

        {/* Main section: Avancement + Activites */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          {/* Avancement par acteur */}
          <div
            style={{
              background: '#fff',
              border: '1px solid #e8edf5',
              borderRadius: '10px',
              padding: '1.5rem',
            }}
          >
            <h2
              style={{
                fontSize: '1rem',
                fontWeight: '700',
                color: '#1a2340',
                margin: '0 0 1.5rem',
              }}
            >
              Avancement par acteur
            </h2>
            <ActeursProgressList />
          </div>

          {/* Activités récentes */}
          <ActivitiesList />
        </div>

        {/* Jalons du cycle */}
        <JalonsTimeline />
      </div>
    );
  }

  // ────────────────────────────────────────────────────────────────────────
  // TABLEAU DE BORD - ADMIN SIRH (Par défaut)
  // ────────────────────────────────────────────────────────────────────────
  return (
    <div className="db-page">
      <h1
        style={{
          fontSize: '1.25rem',
          fontWeight: '700',
          color: '#1a2340',
          margin: '0 0 1.5rem',
        }}
      >
        Tableau de bord
      </h1>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '1.5rem',
          marginBottom: '1.5rem',
        }}
      >
        {/* Left Top Grid (4 KPI Cards) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1rem',
          }}
        >
          {MOCK_ADMIN_KPI_CARDS.map((kpi, i) => (
            <KpiCard key={i} kpi={kpi} />
          ))}
        </div>

        {/* Right Top Card (Alertes & Conformités) */}
        <AlertesList />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '1.5rem',
        }}
      >
        {/* Accès rapide */}
        <AccesRapideList />

        {/* Journal d'activité */}
        <ActivitiesList title="Journal d'activité" />
      </div>
    </div>
  );
}
