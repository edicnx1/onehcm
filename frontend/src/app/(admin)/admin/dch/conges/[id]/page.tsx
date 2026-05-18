'use client';

import {
  getStatutCongeLabel,
  getStatutCongeStyle,
} from '@/domains/dch/leave/types/conges.types';
import { useLeaveDetail } from '@/domains/dch/leave/hooks/useLeaveDetail';
import { useLeaveComment } from '@/domains/dch/leave/hooks/useLeaveComment';
import {
  ArrowLeft,
  CalendarX,
  CheckCircle2,
  ChevronRight,
  Paperclip,
  RefreshCw,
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
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${d.getDate()} ${MOIS_COURT[d.getMonth()]} ${d.getFullYear()}`;
}

function formatPeriode(start: string, end: string): string {
  if (!start) return '—';
  const dStart = new Date(start);
  const dEnd = new Date(end);
  if (isNaN(dStart.getTime())) return start;
  if (!end || start === end) return formatDateCourte(start);
  // Toujours : "1 juin – 16 juin 2026" ou "23 déc. – 3 jan. 2026"
  // Le mois est toujours affiché après chaque jour, l'année uniquement à la fin.
  return `${dStart.getDate()} ${MOIS_COURT[dStart.getMonth()]} – ${dEnd.getDate()} ${MOIS_COURT[dEnd.getMonth()]} ${dEnd.getFullYear()}`;
}

function formatMoisAnnee(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${MOIS_COURT[d.getMonth()]} ${d.getFullYear()}`;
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

/* ── Page principale ────────────────────────────────────────────────────── */

export default function DetailCongesPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const numericId = parseInt(id, 10);
  const [historiqueOuvert, setHistoriqueOuvert] = useState(true);
  const [annotation, setAnnotation] = useState('');
  const [annotationSent, setAnnotationSent] = useState(false);

  // La fusion liste+détail est gérée dans useLeaveDetail (robuste au rafraîchissement)
  const { data, isLoading, isError, error, refetch } =
    useLeaveDetail(numericId);
  const {
    mutate: sendComment,
    isPending: isSending,
    isError: isSendError,
  } = useLeaveComment(numericId);

  function handleSendAnnotation() {
    if (!annotation.trim()) return;
    sendComment(annotation.trim(), {
      onSuccess: () => {
        setAnnotation('');
        setAnnotationSent(true);
        setTimeout(() => setAnnotationSent(false), 4000);
      },
    });
  }

  const employeeName = data?.employeename || '';

  /* ── Chargement ────────────────────────────────────────────────────────── */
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
            Chargement de la demande...
          </span>
        </div>
      </div>
    );
  }

  /* ── Erreur / introuvable ───────────────────────────────────────────────── */
  const btnRetour = (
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
  );

  if (isError) {
    return (
      <div className="db-page">
        {btnRetour}
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="db-page">
        {btnRetour}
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

  const d = data!;
  const statutStyle = getStatutCongeStyle(d.status);
  const periode = formatPeriode(d.startdate, d.enddate ?? '');
  const dureeLabel =
    d.durationouvrables != null
      ? `${d.durationouvrables} jours ouvrables`
      : d.duration != null
        ? `${d.duration} jours`
        : '—';

  // Historique depuis l'API, sinon tableau vide
  const historique = d.historique ?? [];

  return (
    <div className="db-page">
      {/* ── Retour ──────────────────────────────────────────────────────────── */}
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

      {/* ── En-tête ─────────────────────────────────────────────────────────── */}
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
            Demande de {employeeName}
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#6b7a99', margin: 0 }}>
            {d.absencetype}
            <span style={{ margin: '0 0.4rem' }}>·</span>
            {periode}
            {d.duration != null && (
              <>
                <span style={{ margin: '0 0.4rem' }}>·</span>
                {d.duration} jours
              </>
            )}
            {d.employeeservice && (
              <>
                <span style={{ margin: '0 0.4rem' }}>·</span>
                {d.employeeservice}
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
          {getStatutCongeLabel(d.status)}
        </span>
      </div>

      {/* ── Deux colonnes : infos employé + détails demande ─────────────────── */}
      <div
        style={{
          display: 'flex',
          gap: '1.5rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        {/* Informations employé */}
        <InfoCard title="Informations employé">
          <InfoField label="Employé">{employeeName || '—'}</InfoField>

          {d.employeeposition && (
            <InfoField label="Poste">{d.employeeposition}</InfoField>
          )}
        </InfoCard>

        {/* Détails de la demande */}
        <InfoCard title="Détails de la demande">
          <InfoField label="Type">{d.absencetype || '—'}</InfoField>
          <InfoField label="Période">{periode}</InfoField>
          <InfoField label="Durée">{dureeLabel}</InfoField>
          <InfoField label="Motif">{d.motif || '—'}</InfoField>
        </InfoCard>
      </div>

      {/* ── Pièce jointe ────────────────────────────────────────────────────── */}
      {d.attachmentname && (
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
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              background: '#f8fafc',
              border: '1px solid #e8edf5',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              fontSize: '0.875rem',
              color: '#1a2340',
              fontWeight: '500',
              cursor: 'default',
            }}
          >
            <Paperclip size={15} color="#6b7a99" />
            {d.attachmentname}
          </div>
        </div>
      )}

      {/* ── Historique de congé ──────────────────────────────────────────────── */}
      <div
        style={{
          background: '#fff',
          border: '1px solid #e8edf5',
          borderRadius: '10px',
          marginBottom: '1.5rem',
          overflow: 'hidden',
        }}
      >
        <button
          onClick={() => setHistoriqueOuvert((v) => !v)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.25rem 2rem',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          <span
            style={{ fontSize: '0.95rem', fontWeight: '600', color: '#6b7a99' }}
          >
            Historique de congé
          </span>
          <ChevronRight
            size={16}
            style={{
              color: '#94a3b8',
              transform: historiqueOuvert ? 'rotate(90deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s',
            }}
          />
        </button>

        {historiqueOuvert && (
          <div style={{ borderTop: '1px solid #f1f5f9' }}>
            {historique.length > 0 ? (
              historique.map((h, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1rem 2rem',
                    borderBottom:
                      idx < historique.length - 1
                        ? '1px solid #f1f5f9'
                        : 'none',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <p
                      style={{
                        fontSize: '0.9rem',
                        fontWeight: '600',
                        color: '#1a2340',
                        margin: '0 0 0.2rem',
                      }}
                    >
                      {[h.nom, h.prenom].filter(Boolean).join(' ') ||
                        employeeName}
                    </p>
                    <p
                      style={{
                        fontSize: '0.8rem',
                        color: '#6b7a99',
                        margin: 0,
                      }}
                    >
                      {h.annee ?? '—'} : {h.jourspris ?? '—'}j pris ·{' '}
                      {h.joursrestants ?? '—'}j restants
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: '0.8rem',
                      color: '#6b7a99',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Dernière absence : {formatMoisAnnee(h.derniereabsence)}
                  </span>
                </div>
              ))
            ) : (
              <div
                style={{
                  padding: '1.5rem 2rem',
                  textAlign: 'center',
                }}
              >
                <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                  Aucun historique disponible.
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Annotation de l'employé (si présente) ──────────────────────────── */}
      {d.commentaire && (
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
            &ldquo;{d.commentaire}&rdquo;
          </div>
        </div>
      )}

      {/* ── Formulaire d'annotation ─────────────────────────────────────────── */}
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
          Annotation
        </h3>

        {annotationSent && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '8px',
              padding: '0.6rem 1rem',
              marginBottom: '1rem',
              fontSize: '0.82rem',
              color: '#16a34a',
              fontWeight: '500',
            }}
          >
            <CheckCircle2 size={14} />
            Annotation envoyée avec succès à l&apos;employé et au Correspondant
            RH.
          </div>
        )}

        {isSendError && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              padding: '0.6rem 1rem',
              marginBottom: '1rem',
              fontSize: '0.82rem',
              color: '#dc2626',
              fontWeight: '500',
            }}
          >
            L&apos;envoi a échoué. Veuillez réessayer.
          </div>
        )}

        <textarea
          value={annotation}
          onChange={(e) => setAnnotation(e.target.value)}
          placeholder="Rédigez votre annotation ici..."
          rows={4}
          disabled={isSending}
          style={{
            width: '100%',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            fontSize: '0.85rem',
            color: '#1a2340',
            fontFamily: 'inherit',
            resize: 'vertical',
            outline: 'none',
            boxSizing: 'border-box',
            background: isSending ? '#f8fafc' : '#fff',
            transition: 'border-color 0.15s',
          }}
          onFocus={(e) => (e.target.style.borderColor = '#1a3a6b')}
          onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            marginTop: '0.75rem',
          }}
        >
          <button
            onClick={handleSendAnnotation}
            disabled={isSending || !annotation.trim()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background:
                isSending || !annotation.trim() ? '#94a3b8' : '#1a3a6b',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              padding: '0.6rem 1.25rem',
              fontSize: '0.85rem',
              fontWeight: '600',
              cursor:
                isSending || !annotation.trim() ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit',
              transition: 'background 0.15s',
            }}
          >
            {isSending ? (
              <>
                <RefreshCw size={13} className="animate-spin" />
                Envoi en cours...
              </>
            ) : (
              "Envoyer l'annotation"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
