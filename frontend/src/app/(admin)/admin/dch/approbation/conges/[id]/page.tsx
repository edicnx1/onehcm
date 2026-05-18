'use client';

import {
  getStatutCongeLabel,
  getStatutCongeStyle,
} from '@/domains/dch/leave/types/conges.types';
import { useApprobationLeaveDetail } from '@/domains/dch/approbation/hooks/useApprobationLeaveDetail';
import { useApprobationLeaveActions } from '@/domains/dch/approbation/hooks/useApprobationActions';
import { downloadLeaveAttachment } from '@/domains/dch/approbation/services/approbation.service';
import type { ApprobationLeaveRaw } from '@/domains/dch/approbation/types/approbation.types';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  CalendarX,
  CheckCircle2,
  Clock,
  Download,
  Paperclip,
  RefreshCw,
  Send,
  XCircle,
} from 'lucide-react';
import { ErrorState } from '@/components/shared';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

/* ── Helpers ────────────────────────────────────────────────────────────── */

const MOIS_COURT = [
  'jan.',
  'fév.',
  'mar.',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

function formatDateCourte(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
}

function formatPeriode(start: string, end: string): string {
  if (!start) return '—';
  const dStart = new Date(start);
  const dEnd = new Date(end);
  if (isNaN(dStart.getTime())) return start;
  const sameYear = dStart.getFullYear() === dEnd.getFullYear();
  const sameMois = sameYear && dStart.getMonth() === dEnd.getMonth();
  if (!end || start === end) {
    return `${dStart.getDate()} ${MOIS_COURT[dStart.getMonth()]} ${dStart.getFullYear()}`;
  }
  if (sameMois) {
    return `${dStart.getDate()} – ${dEnd.getDate()} ${MOIS_COURT[dStart.getMonth()]} ${dStart.getFullYear()}`;
  }
  if (sameYear) {
    return `${dStart.getDate()} ${MOIS_COURT[dStart.getMonth()]} – ${dEnd.getDate()} ${MOIS_COURT[dEnd.getMonth()]} ${dStart.getFullYear()}`;
  }
  return `${dStart.getDate()} ${MOIS_COURT[dStart.getMonth()]} ${dStart.getFullYear()} – ${dEnd.getDate()} ${MOIS_COURT[dEnd.getMonth()]} ${dEnd.getFullYear()}`;
}

/* ── Sous-composants ────────────────────────────────────────────────────── */

function InfoField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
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
      <div style={{ fontSize: '0.9rem', color: '#1a2340', fontWeight: '600' }}>
        {children}
      </div>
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
        minWidth: '280px',
      }}
    >
      <h3
        style={{
          fontSize: '0.95rem',
          fontWeight: '600',
          color: '#6b7a99',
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

function HistoryItem({
  icon,
  title,
  subtitle,
  isLast = false,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  isLast?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        gap: '0.75rem',
        paddingBottom: isLast ? 0 : '1rem',
        borderBottom: isLast ? 'none' : '1px solid #f1f5f9',
      }}
    >
      <div
        style={{
          width: '2rem',
          height: '2rem',
          borderRadius: '50%',
          background: '#f8fafc',
          border: '1px solid #e8edf5',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          marginTop: '0.1rem',
        }}
      >
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <p
          style={{
            fontSize: '0.875rem',
            color: '#1a2340',
            fontWeight: '600',
            margin: '0 0 0.2rem',
          }}
        >
          {title}
        </p>
        <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: 0 }}>
          {subtitle}
        </p>
      </div>
    </div>
  );
}

/* ── Bouton retour réutilisable ─────────────────────────────────────────── */

function BtnRetour({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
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
  );
}

/* ── Page principale ────────────────────────────────────────────────────── */

export default function ApprobationCongeDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const numericId = parseInt(id, 10);

  const [frozenLeave, setFrozenLeave] = useState<ApprobationLeaveRaw | null>(
    null
  );
  const [rejetOuvert, setRejetOuvert] = useState(false);
  const [motifRejet, setMotifRejet] = useState('');
  const [actionFeedback, setActionFeedback] = useState<
    'valide' | 'rejete' | null
  >(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const {
    data: leave,
    isLoading,
    isError,
    error,
    refetch: refetchDetail,
  } = useApprobationLeaveDetail(numericId);
  const { validate, reject } = useApprobationLeaveActions(numericId);

  const isPending = validate.isPending || reject.isPending;
  const isActionDone = actionFeedback !== null;

  function handleValider() {
    validate.mutate(undefined, {
      onSuccess: () => {
        setFrozenLeave(leave ?? null);
        setActionFeedback('valide');
      },
    });
  }

  function handleRejeter() {
    if (!motifRejet.trim()) return;
    reject.mutate(motifRejet.trim(), {
      onSuccess: () => {
        setFrozenLeave(leave ?? null);
        setActionFeedback('rejete');
        setRejetOuvert(false);
      },
    });
  }

  /* ── Chargement ──────────────────────────────────────────────────────── */
  if (isLoading && !isActionDone) {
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
            Chargement de la demande...
          </span>
        </div>
      </div>
    );
  }

  /* ── Vue résultat — rendu AVANT le check erreur pour éviter le flash ── */
  if (isActionDone && frozenLeave) {
    const leave = frozenLeave;
    const periode = formatPeriode(leave.start_date, leave.end_date ?? '');
    const isValide = actionFeedback === 'valide';

    const histItems: Array<{
      icon: React.ReactNode;
      title: string;
      subtitle: string;
    }> = [];

    histItems.push({
      icon: <Send size={12} color="#64748b" />,
      title: `Demande reçue de ${leave.employee_name} · ${leave.absence_type || '—'}`,
      subtitle: `${formatDateCourte(leave.start_date)} · RH et employé notifiés`,
    });

    if (leave.commentaire_chef) {
      histItems.push({
        icon: <CheckCircle2 size={12} color="#0369a1" />,
        title: `Annotation du chef · "${leave.commentaire_chef}"`,
        subtitle: 'RH notifié',
      });
    }

    histItems.push({
      icon: isValide ? (
        <CheckCircle2 size={12} color="#16a34a" />
      ) : (
        <XCircle size={12} color="#dc2626" />
      ),
      title: isValide
        ? `Demande validée · ${leave.days_count ?? 0} jour${(leave.days_count ?? 0) > 1 ? 's' : ''} accordés`
        : `Demande rejetée · Motif enregistré`,
      subtitle: 'Automatique',
    });

    histItems.push({
      icon: <Bell size={12} color="#d97706" />,
      title: 'Employé et chef notifiés du résultat',
      subtitle: 'Automatique',
    });

    return (
      <div className="db-page">
        <BtnRetour onClick={() => router.back()} />

        {/* En-tête */}
        <div
          style={{
            background: '#fff',
            border: '1px solid #e8edf5',
            borderRadius: '10px',
            padding: '1.75rem 2rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1
              style={{
                fontSize: '1.35rem',
                fontWeight: '700',
                color: '#1a2340',
                margin: '0 0 0.35rem',
              }}
            >
              Demande de {leave.employee_name}
            </h1>
            <p style={{ fontSize: '0.85rem', color: '#6b7a99', margin: 0 }}>
              {leave.absence_type || '—'}
              {periode && (
                <>
                  <span style={{ margin: '0 0.4rem' }}>·</span>
                  {periode}
                </>
              )}
              {leave.days_count != null && (
                <>
                  <span style={{ margin: '0 0.4rem' }}>·</span>
                  {leave.days_count} jour{leave.days_count > 1 ? 's' : ''}
                </>
              )}
            </p>
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: isValide ? '#dcfce7' : '#fee2e2',
              color: isValide ? '#16a34a' : '#991b1b',
              padding: '0.35rem 1rem',
              borderRadius: '20px',
              fontSize: '0.8rem',
              fontWeight: '600',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: isValide ? '#22c55e' : '#ef4444',
                flexShrink: 0,
              }}
            />
            {isValide ? 'Validé' : 'Rejeté'}
          </span>
        </div>

        {/* Banner résultat */}
        <div
          style={{
            background: isValide ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${isValide ? '#bbf7d0' : '#fecaca'}`,
            borderRadius: '10px',
            padding: '1rem 1.5rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
          }}
        >
          {isValide ? (
            <CheckCircle2
              size={18}
              color="#16a34a"
              style={{ flexShrink: 0, marginTop: '0.1rem' }}
            />
          ) : (
            <XCircle
              size={18}
              color="#dc2626"
              style={{ flexShrink: 0, marginTop: '0.1rem' }}
            />
          )}
          <div>
            <p
              style={{
                fontSize: '0.9rem',
                color: isValide ? '#15803d' : '#991b1b',
                fontWeight: '700',
                margin: '0 0 0.2rem',
              }}
            >
              {isValide
                ? 'Demande de congé validée'
                : 'Demande de congé rejetée'}
            </p>
            <p
              style={{
                fontSize: '0.82rem',
                color: isValide ? '#16a34a' : '#dc2626',
                margin: 0,
              }}
            >
              {isValide
                ? `${leave.days_count ?? 0} jour${(leave.days_count ?? 0) > 1 ? 's' : ''} accordés à ${leave.employee_name}. L'employé et le chef de service ont été notifiés automatiquement.`
                : `La demande a été rejetée. L'employé et le chef de service ont été notifiés automatiquement.`}
            </p>
          </div>
        </div>

        {/* Résumé de la demande */}
        <div
          style={{
            background: '#fff',
            border: '1px solid #e8edf5',
            borderRadius: '10px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <h3
            style={{
              fontSize: '0.95rem',
              fontWeight: '600',
              color: '#6b7a99',
              margin: '0 0 1rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid #f1f5f9',
            }}
          >
            Résumé de la demande
          </h3>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div
              style={{
                background: '#f8fafc',
                borderRadius: '10px',
                padding: '1rem 1.5rem',
                flex: 1,
                minWidth: '140px',
              }}
            >
              <p
                style={{
                  fontSize: '0.78rem',
                  color: '#6b7a99',
                  margin: '0 0 0.35rem',
                  fontWeight: '500',
                }}
              >
                Employé
              </p>
              <p
                style={{
                  fontSize: '0.95rem',
                  color: '#1a2340',
                  margin: 0,
                  fontWeight: '700',
                }}
              >
                {leave.employee_name}
              </p>
            </div>
            <div
              style={{
                background: '#f8fafc',
                borderRadius: '10px',
                padding: '1rem 1.5rem',
                flex: 1,
                minWidth: '140px',
              }}
            >
              <p
                style={{
                  fontSize: '0.78rem',
                  color: '#6b7a99',
                  margin: '0 0 0.35rem',
                  fontWeight: '500',
                }}
              >
                Type
              </p>
              <p
                style={{
                  fontSize: '0.95rem',
                  color: '#1a2340',
                  margin: 0,
                  fontWeight: '700',
                }}
              >
                {leave.absence_type || '—'}
              </p>
            </div>
            <div
              style={{
                background: '#f8fafc',
                borderRadius: '10px',
                padding: '1rem 1.5rem',
                flex: 1,
                minWidth: '140px',
              }}
            >
              <p
                style={{
                  fontSize: '0.78rem',
                  color: '#6b7a99',
                  margin: '0 0 0.35rem',
                  fontWeight: '500',
                }}
              >
                Période
              </p>
              <p
                style={{
                  fontSize: '0.95rem',
                  color: '#1a2340',
                  margin: 0,
                  fontWeight: '700',
                }}
              >
                {periode}
              </p>
            </div>
            <div
              style={{
                background: isValide ? '#f0fdf4' : '#fef2f2',
                borderRadius: '10px',
                padding: '1rem 1.5rem',
                flex: 1,
                minWidth: '140px',
              }}
            >
              <p
                style={{
                  fontSize: '0.78rem',
                  color: isValide ? '#15803d' : '#991b1b',
                  margin: '0 0 0.35rem',
                  fontWeight: '500',
                }}
              >
                Durée
              </p>
              <p
                style={{
                  fontSize: '1.4rem',
                  color: isValide ? '#16a34a' : '#dc2626',
                  margin: 0,
                  fontWeight: '700',
                }}
              >
                {leave.days_count ?? 0}{' '}
                <span style={{ fontSize: '0.85rem' }}>
                  jour{(leave.days_count ?? 0) > 1 ? 's' : ''}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Historique complet */}
        <div
          style={{
            background: '#fff',
            border: '1px solid #e8edf5',
            borderRadius: '10px',
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1.25rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid #f1f5f9',
            }}
          >
            <Clock size={15} color="#6b7a99" />
            <h3
              style={{
                fontSize: '0.95rem',
                fontWeight: '600',
                color: '#6b7a99',
                margin: 0,
              }}
            >
              Historique complet
            </h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {histItems.map((item, i) => (
              <HistoryItem
                key={i}
                icon={item.icon}
                title={item.title}
                subtitle={item.subtitle}
                isLast={i === histItems.length - 1}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ── Erreur / introuvable ────────────────────────────────────────────── */
  if (isError) {
    return (
      <div className="db-page">
        <BtnRetour onClick={() => router.back()} />
        <ErrorState error={error} onRetry={refetchDetail} />
      </div>
    );
  }

  if (!leave) {
    return (
      <div className="db-page">
        <BtnRetour onClick={() => router.back()} />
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
            Demande introuvable
          </span>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            Cette demande n&apos;existe pas ou a été supprimée.
          </span>
        </div>
      </div>
    );
  }

  const statutStyle = getStatutCongeStyle(leave.status);
  const periode = formatPeriode(leave.start_date, leave.end_date ?? '');

  const STATUTS_TRAITES = new Set([
    'VALIDE_RH',
    'APPROVED',
    'REJECTED',
    'REJETE',
    'CORRECTED',
    'VALIDATED',
  ]);
  const dejaTraitee = STATUTS_TRAITES.has(leave.status);

  return (
    <div className="db-page">
      <BtnRetour onClick={() => router.back()} />

      {/* ── En-tête ───────────────────────────────────────────────────────── */}
      <div
        style={{
          background: '#fff',
          border: '1px solid #e8edf5',
          borderRadius: '10px',
          padding: '1.75rem 2rem',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '1.35rem',
              fontWeight: '700',
              color: '#1a2340',
              margin: '0 0 0.35rem',
            }}
          >
            Demande de {leave.employee_name}
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#6b7a99', margin: 0 }}>
            {leave.absence_type || '—'}
            {periode && (
              <>
                <span style={{ margin: '0 0.4rem' }}>·</span>
                {periode}
              </>
            )}
            {leave.days_count != null && (
              <>
                <span style={{ margin: '0 0.4rem' }}>·</span>
                {leave.days_count} jour{leave.days_count > 1 ? 's' : ''}
              </>
            )}
          </p>
        </div>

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
            flexShrink: 0,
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
          {getStatutCongeLabel(leave.status)}
        </span>
      </div>

      {/* ── Deux colonnes ─────────────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          gap: '1.5rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        <InfoCard title="Informations employé">
          <InfoField label="Employé">{leave.employee_name || '—'}</InfoField>
          <InfoField label="Matricule">{leave.matricule || '—'}</InfoField>
          <InfoField label="Date de début">
            {leave.start_date ? formatDateCourte(leave.start_date) : '—'}
          </InfoField>
          <InfoField label="Date de fin">
            {leave.end_date ? formatDateCourte(leave.end_date) : '—'}
          </InfoField>
        </InfoCard>

        <InfoCard title="Détails de la demande">
          <InfoField label="Type d'absence">
            {leave.absence_type || '—'}
          </InfoField>
          <InfoField label="Période">{periode}</InfoField>
          <InfoField label="Durée">
            {leave.days_count != null
              ? `${leave.days_count} jour${leave.days_count > 1 ? 's' : ''}`
              : '—'}
          </InfoField>
          <InfoField label="Motif déclaré">{leave.motif || '—'}</InfoField>
        </InfoCard>
      </div>

      {/* ── Pièce jointe ──────────────────────────────────────────────────── */}
      <div
        style={{
          background: '#fff',
          border: '1px solid #e8edf5',
          borderRadius: '10px',
          padding: '1.5rem',
          marginBottom: '1.5rem',
        }}
      >
        <h3
          style={{
            fontSize: '0.95rem',
            fontWeight: '600',
            color: '#6b7a99',
            margin: '0 0 1rem',
            paddingBottom: '0.75rem',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          Pièce jointe
        </h3>
        {leave.piece_jointe_filename ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              padding: '0.75rem 1rem',
              border: '1px solid #e8edf5',
              borderRadius: '8px',
              background: '#f8fafc',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                minWidth: 0,
              }}
            >
              <Paperclip size={14} color="#64748b" style={{ flexShrink: 0 }} />
              <span
                style={{
                  fontSize: '0.85rem',
                  color: '#1a2340',
                  fontWeight: '500',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {leave.piece_jointe_filename}
              </span>
            </div>
            {leave.piece_jointe_blob_id && (
              <button
                onClick={async () => {
                  setIsDownloading(true);
                  try {
                    await downloadLeaveAttachment(
                      leave.id,
                      leave.piece_jointe_filename!
                    );
                  } finally {
                    setIsDownloading(false);
                  }
                }}
                disabled={isDownloading}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.35rem 0.85rem',
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px',
                  background: '#fff',
                  fontSize: '0.8rem',
                  color: '#374660',
                  fontWeight: '500',
                  cursor: isDownloading ? 'not-allowed' : 'pointer',
                  flexShrink: 0,
                  fontFamily: 'inherit',
                  opacity: isDownloading ? 0.6 : 1,
                }}
              >
                {isDownloading ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />{' '}
                    Téléchargement...
                  </>
                ) : (
                  <>
                    <Download size={13} /> Télécharger
                  </>
                )}
              </button>
            )}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1rem',
              border: '1px solid #e8edf5',
              borderRadius: '8px',
            }}
          >
            <Paperclip size={14} color="#94a3b8" />
            <span
              style={{
                color: '#94a3b8',
                fontStyle: 'italic',
                fontSize: '0.85rem',
              }}
            >
              Aucune pièce jointe
            </span>
          </div>
        )}
      </div>

      {/* ── Annotation du chef de secteur ────────────────────────────────── */}
      {leave.commentaire_chef && (
        <div
          style={{
            background: '#fff',
            border: '1px solid #e8edf5',
            borderRadius: '10px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <h3
            style={{
              fontSize: '0.95rem',
              fontWeight: '700',
              color: '#6b7a99',
              margin: '0 0 1rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid #f1f5f9',
            }}
          >
            Annotation du chef de secteur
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
            &ldquo;{leave.commentaire_chef}&rdquo;
          </div>
        </div>
      )}

      {/* ── Erreur mutation ───────────────────────────────────────────────── */}
      {(validate.isError || reject.isError) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '10px',
            padding: '1rem 1.5rem',
            marginBottom: '1.5rem',
            fontSize: '0.875rem',
            color: '#dc2626',
            fontWeight: '500',
          }}
        >
          <AlertCircle size={16} />
          Une erreur est survenue. Veuillez réessayer.
        </div>
      )}

      {/* ── Zone de rejet (motif) ─────────────────────────────────────────── */}
      {rejetOuvert && (
        <div
          style={{
            background: '#fff',
            border: '1px solid #fecaca',
            borderRadius: '10px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <h3
            style={{
              fontSize: '0.95rem',
              fontWeight: '600',
              color: '#dc2626',
              margin: '0 0 1rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid #fee2e2',
            }}
          >
            Motif du rejet
          </h3>
          <textarea
            value={motifRejet}
            onChange={(e) => setMotifRejet(e.target.value)}
            rows={3}
            disabled={reject.isPending}
            style={{
              width: '100%',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              fontSize: '0.85rem',
              color: '#1a2340',
              fontFamily: 'inherit',
              resize: 'vertical',
              outline: 'none',
              boxSizing: 'border-box',
              background: reject.isPending ? '#f8fafc' : '#fff',
            }}
            onFocus={(e) => (e.target.style.borderColor = '#ef4444')}
            onBlur={(e) => (e.target.style.borderColor = '#fecaca')}
          />
          <div
            style={{
              display: 'flex',
              gap: '0.75rem',
              justifyContent: 'flex-end',
              marginTop: '0.75rem',
            }}
          >
            <button
              onClick={() => {
                setRejetOuvert(false);
                setMotifRejet('');
              }}
              disabled={reject.isPending}
              style={{
                padding: '0.6rem 1.25rem',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                background: '#fff',
                fontSize: '0.85rem',
                color: '#374660',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontWeight: '500',
              }}
            >
              Annuler
            </button>
            <button
              onClick={handleRejeter}
              disabled={reject.isPending || !motifRejet.trim()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.6rem 1.25rem',
                border: 'none',
                borderRadius: '8px',
                background:
                  reject.isPending || !motifRejet.trim()
                    ? '#fca5a5'
                    : '#dc2626',
                color: '#fff',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor:
                  reject.isPending || !motifRejet.trim()
                    ? 'not-allowed'
                    : 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {reject.isPending ? (
                <>
                  <RefreshCw size={13} className="animate-spin" /> Rejet en
                  cours...
                </>
              ) : (
                'Confirmer le rejet'
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Boutons d'action ─────────────────────────────────────────────── */}
      {!dejaTraitee && !isActionDone && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '1rem',
            paddingTop: '0.5rem',
          }}
        >
          <button
            onClick={() => {
              setRejetOuvert((v) => !v);
              setMotifRejet('');
            }}
            disabled={isPending}
            style={{
              padding: '0.75rem 2rem',
              border: 'none',
              borderRadius: '8px',
              background: isPending ? '#fca5a5' : '#dc2626',
              color: '#fff',
              fontSize: '0.9rem',
              fontWeight: '700',
              cursor: isPending ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit',
              minWidth: '120px',
            }}
          >
            Rejeter
          </button>
          <button
            onClick={handleValider}
            disabled={isPending}
            style={{
              padding: '0.75rem 2rem',
              border: 'none',
              borderRadius: '8px',
              background: isPending ? '#86efac' : '#16a34a',
              color: '#fff',
              fontSize: '0.9rem',
              fontWeight: '700',
              cursor: isPending ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit',
              minWidth: '120px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              justifyContent: 'center',
            }}
          >
            {validate.isPending ? (
              <>
                <RefreshCw size={14} className="animate-spin" /> Validation...
              </>
            ) : (
              'Valider'
            )}
          </button>
        </div>
      )}
    </div>
  );
}
