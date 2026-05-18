'use client';

import {
  getStatutHSLabel,
  getStatutHSStyle,
} from '@/domains/dch/overtime/types/heures-supplementaires.types';
import { useOvertimeDetail } from '@/domains/dch/overtime/hooks/useOvertimeDetail';
import { useOvertimeTypes } from '@/domains/dch/overtime/hooks/useOvertimeTypes';
import { useOvertimeEmployees } from '@/domains/dch/overtime/hooks/useOvertimeEmployees';
import EditDeclarationHSModal from '@/domains/dch/overtime/components/EditDeclarationHSModal';
import { ArrowLeft, CalendarX, RefreshCw } from 'lucide-react';
import { ErrorState } from '@/components/shared';
import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

/* ── Helpers ────────────────────────────────────────────────────────────── */

const MOIS_FR = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

function formatDateLongue(dateStr: string): string {
  const [annee, mois, jour] = dateStr.split('-');
  if (!annee || !mois || !jour) return dateStr;
  return `${parseInt(jour)} ${MOIS_FR[parseInt(mois) - 1]} ${annee}`;
}

function formatHeures(h: number): string {
  const totalMin = Math.round(h * 60);
  const heures = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  return minutes === 0 ? `${heures}h` : `${heures}h ${minutes}min`;
}

/* ── Sous-composants ────────────────────────────────────────────────────── */

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        border: '1px solid #e8edf5',
        borderRadius: '8px',
        padding: '0.75rem 1rem',
        background: '#f8fafc',
      }}
    >
      <p
        style={{
          fontSize: '0.75rem',
          color: '#6b7a99',
          margin: '0 0 0.25rem',
          fontWeight: '500',
        }}
      >
        {label}
      </p>
      <p
        style={{
          fontSize: '0.9rem',
          color: '#1a2340',
          margin: 0,
          fontWeight: '600',
        }}
      >
        {value || '—'}
      </p>
    </div>
  );
}

function InfoCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e8edf5',
        borderRadius: '10px',
        padding: '1.5rem',
        flex: 1,
        minWidth: '260px',
      }}
    >
      <h3
        style={{
          fontSize: '0.95rem',
          fontWeight: '700',
          color: '#1a2340',
          margin: '0 0 1rem',
          paddingBottom: '0.75rem',
          borderBottom: '1px solid #f1f5f9',
        }}
      >
        {title}
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {children}
      </div>
    </div>
  );
}

/* ── Page principale ────────────────────────────────────────────────────── */

export default function DetailDeclarationHSPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const numericId = parseInt(id, 10);

  const [editOpen, setEditOpen] = useState(false);

  const {
    data: declaration,
    isLoading,
    isError,
    error,
    refetch,
  } = useOvertimeDetail(numericId);
  const { data: overtimeTypes = [] } = useOvertimeTypes();
  const { data: employees = [] } = useOvertimeEmployees();

  const employee = employees.find((e) => e.id === declaration?.employeeid);
  const employeeName = employee
    ? `${employee.nom} ${employee.prenom}`.trim()
    : declaration?.employeename || '';

  const typeLabels = useMemo(() => {
    const map: Record<string, string> = {};
    overtimeTypes.forEach((t) => {
      map[t.code] = t.label;
    });
    return map;
  }, [overtimeTypes]);

  /* ── États de chargement / erreur ─────────────────────────────────────── */

  if (isLoading) {
    return (
      <div
        className="db-page"
        style={{
          display: 'flex',
          justifyContent: 'center',
          paddingTop: '4rem',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <RefreshCw
            size={28}
            color="#cbd5e1"
            strokeWidth={1.5}
            className="animate-spin"
          />
          <span
            style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: '500' }}
          >
            Chargement de la déclaration...
          </span>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="db-page">
        <button
          onClick={() => router.back()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: '#374660',
            fontSize: '0.9rem',
            fontWeight: '600',
            padding: 0,
            marginBottom: '1.5rem',
            fontFamily: 'inherit',
          }}
        >
          <ArrowLeft size={16} /> Retour
        </button>
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  if (!declaration) {
    return (
      <div className="db-page">
        <button
          onClick={() => router.back()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: '#374660',
            fontSize: '0.9rem',
            fontWeight: '600',
            padding: 0,
            marginBottom: '1.5rem',
            fontFamily: 'inherit',
          }}
        >
          <ArrowLeft size={16} /> Retour
        </button>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.75rem',
            paddingTop: '3rem',
          }}
        >
          <CalendarX size={40} color="#cbd5e1" strokeWidth={1.5} />
          <span
            style={{ fontSize: '0.9rem', color: '#1a2340', fontWeight: '600' }}
          >
            Déclaration introuvable
          </span>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            Cette déclaration n&apos;existe pas ou a été supprimée.
          </span>
        </div>
      </div>
    );
  }

  const statutStyle = getStatutHSStyle(declaration.status);

  return (
    <div className="db-page">
      {/* ── Navigation retour ───────────────────────────────────────────── */}
      <button
        onClick={() => router.back()}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          color: '#374660',
          fontSize: '0.9rem',
          fontWeight: '600',
          padding: 0,
          marginBottom: '1.5rem',
          fontFamily: 'inherit',
        }}
      >
        <ArrowLeft size={16} />
        Retour
      </button>

      {/* ── En-tête ─────────────────────────────────────────────────────── */}
      <div
        style={{
          background: '#fff',
          border: '1px solid #e8edf5',
          borderRadius: '10px',
          padding: '1.5rem 2rem',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '1.2rem',
              fontWeight: '700',
              color: '#1a2340',
              margin: '0 0 0.2rem',
            }}
          >
            Déclaration - {employeeName}
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#6b7a99', margin: 0 }}>
            {declaration.employeename}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: statutStyle.background,
              color: statutStyle.color,
              padding: '0.35rem 1rem',
              borderRadius: '20px',
              fontSize: '0.8rem',
              fontWeight: '600',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: statutStyle.dot,
                flexShrink: 0,
              }}
            />
            {getStatutHSLabel(declaration.status)}
          </span>

          {/* <button
            onClick={() => setEditOpen(true)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
              background: '#1a3a6b', color: '#fff',
              border: 'none', borderRadius: '8px',
              padding: '0.45rem 1rem',
              fontSize: '0.82rem', fontWeight: '600',
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            <Pencil size={13} />
            Modifier
          </button> */}
        </div>
      </div>

      {/* ── Deux colonnes d'informations ─────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          gap: '1.5rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        <InfoCard title="Informations de l'agent">
          <InfoField label="Agent" value={employeeName} />
          <InfoField
            label="Date de déclaration"
            value={formatDateLongue(declaration.workdate)}
          />
        </InfoCard>

        <InfoCard title="Détail de la déclaration">
          <InfoField
            label="Heures effectuées"
            value={
              declaration.hours !== undefined
                ? formatHeures(declaration.hours)
                : '—'
            }
          />
          <InfoField
            label="Type d'heures"
            value={typeLabels[declaration.ratecode] ?? declaration.ratecode}
          />
          <InfoField label="Motif" value={declaration.motif ?? ''} />
        </InfoCard>
      </div>

      {/* ── Modal de modification ────────────────────────────────────────── */}
      <EditDeclarationHSModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        declaration={declaration}
      />

      {/* ── Annotation de l'employé ──────────────────────────────────────── */}
      {declaration.commentaire && (
        <div
          style={{
            background: '#fff',
            border: '1px solid #e8edf5',
            borderRadius: '10px',
            padding: '1.5rem',
          }}
        >
          <h3
            style={{
              fontSize: '0.95rem',
              fontWeight: '700',
              color: '#1a2340',
              margin: '0 0 1rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid #f1f5f9',
            }}
          >
            Annotation de l&apos;employé
          </h3>
          <div
            style={{
              background: '#fff7ed',
              border: '1px solid #fed7aa',
              borderRadius: '8px',
              padding: '0.9rem 1rem',
              fontSize: '0.875rem',
              color: '#c2410c',
              fontStyle: 'italic',
            }}
          >
            &ldquo;{declaration.commentaire}&rdquo;
          </div>
        </div>
      )}
    </div>
  );
}
