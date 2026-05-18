'use client';

import {
  getStatutHSLabel,
  getStatutHSStyle,
} from '@/domains/dch/overtime/types/heures-supplementaires.types';
import { useApprobationOvertimeDetail } from '@/domains/dch/approbation/hooks/useApprobationOvertimeDetail';
import type { ApprobationOvertimeRaw } from '@/domains/dch/approbation/types/approbation.types';
import { useApprobationOvertimeActions } from '@/domains/dch/approbation/hooks/useApprobationActions';
import { useOvertimeTypes } from '@/domains/dch/overtime/hooks/useOvertimeTypes';
import CorrectionHSModal from '@/domains/dch/approbation/components/CorrectionHSModal';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bell,
  CalendarX,
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
} from 'lucide-react';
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
  if (!dateStr) return '—';
  const [annee, mois, jour] = dateStr.split('-');
  if (!annee || !mois || !jour) return dateStr;
  return `${parseInt(jour)} ${MOIS_FR[parseInt(mois) - 1]} ${annee}`;
}

function formatDateCourte(dateStr: string): string {
  if (!dateStr) return '—';
  const [annee, mois, jour] = dateStr.split('-');
  if (!annee || !mois || !jour) return dateStr;
  return `${parseInt(jour).toString().padStart(2, '0')}/${parseInt(mois).toString().padStart(2, '0')}/${annee}`;
}

function formatHeures(h: number): string {
  const totalMin = Math.round(h * 60);
  const heures = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  return minutes === 0
    ? `${heures} heure${heures > 1 ? 's' : ''}`
    : `${heures}h ${minutes}min`;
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

function ResultCard({
  label,
  value,
  variant,
}: {
  label: string;
  value: string;
  variant: 'gray' | 'orange' | 'green';
}) {
  const styles = {
    gray: { bg: '#f1f5f9', labelColor: '#64748b', valueColor: '#475569' },
    orange: { bg: '#fff7ed', labelColor: '#c2410c', valueColor: '#c2410c' },
    green: { bg: '#f0fdf4', labelColor: '#15803d', valueColor: '#16a34a' },
  };
  const s = styles[variant];
  return (
    <div
      style={{
        background: s.bg,
        borderRadius: '10px',
        padding: '1.25rem 1.5rem',
        flex: 1,
        minWidth: '150px',
      }}
    >
      <p
        style={{
          fontSize: '0.8rem',
          color: s.labelColor,
          margin: '0 0 0.5rem',
          fontWeight: '500',
        }}
      >
        {label}
      </p>
      <p
        style={{
          fontSize: '1.6rem',
          color: s.valueColor,
          margin: 0,
          fontWeight: '700',
        }}
      >
        {value}
      </p>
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

/* ── Page principale ────────────────────────────────────────────────────── */

export default function ApprobationOvertimeDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const numericId = parseInt(id, 10);

  const [correctionModalOuverte, setCorrectionModalOuverte] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<
    'valide' | 'corrige' | null
  >(null);
  const [heuresCorrigeesAppliquees, setHeuresCorrigeesAppliquees] = useState<
    number | null
  >(null);
  const [frozenDeclaration, setFrozenDeclaration] =
    useState<ApprobationOvertimeRaw | null>(null);

  const {
    data: declaration,
    isLoading,
    isError,
    error,
    refetch: refetchDetail,
  } = useApprobationOvertimeDetail(numericId);
  const { data: overtimeTypes = [] } = useOvertimeTypes();
  const { validate, correct } = useApprobationOvertimeActions(numericId);

  const typeLabels = useMemo(() => {
    const map: Record<string, string> = {};
    overtimeTypes.forEach((t) => {
      map[t.code] = t.label;
    });
    return map;
  }, [overtimeTypes]);

  const isPending = validate.isPending || correct.isPending;
  const isActionDone = actionFeedback !== null;

  function handleValider() {
    validate.mutate(undefined, {
      onSuccess: () => {
        setFrozenDeclaration(declaration ?? null);
        setActionFeedback('valide');
      },
    });
  }

  function handleCorrectionSubmit(heuresCorrigees: number, motif: string) {
    setHeuresCorrigeesAppliquees(heuresCorrigees);
    correct.mutate(
      { heuresCorrigees, motif, heuresSignalees: declaration?.hours },
      {
        onSuccess: () => {
          setFrozenDeclaration(declaration ?? null);
          setCorrectionModalOuverte(false);
          validate.mutate(undefined, {
            onSuccess: () => setActionFeedback('corrige'),
          });
        },
      }
    );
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
            Chargement de la déclaration...
          </span>
        </div>
      </div>
    );
  }

  /* ── Vue résultat — rendu AVANT le check erreur pour éviter le flash ── */
  if (isActionDone && frozenDeclaration) {
    const declaration = frozenDeclaration;
    const heuresRetenues =
      actionFeedback === 'corrige'
        ? (heuresCorrigeesAppliquees ?? declaration.hours)
        : declaration.hours;

    const histItems: Array<{
      icon: React.ReactNode;
      title: string;
      subtitle: string;
    }> = [];

    histItems.push({
      icon: <Send size={12} color="#64748b" />,
      title: `Déclaration reçue de ${declaration.employeeName} · ${formatHeures(declaration.hours)}`,
      subtitle: `${formatDateCourte(declaration.workDate)} · RH et employé notifiés`,
    });

    if (declaration.commentaireEmploye) {
      histItems.push({
        icon: <CheckCircle2 size={12} color="#16a34a" />,
        title: `Annotation de ${declaration.employeeName} · "${declaration.commentaireEmploye}"`,
        subtitle: 'Chef et RH notifiés',
      });
    }

    if (declaration.commentaireChef) {
      histItems.push({
        icon: <CheckCircle2 size={12} color="#0369a1" />,
        title: `Annotation du chef · "${declaration.commentaireChef}"`,
        subtitle: 'RH notifié',
      });
    }

    if (actionFeedback === 'corrige' && heuresCorrigeesAppliquees !== null) {
      histItems.push({
        icon: <AlertTriangle size={12} color="#d97706" />,
        title: `Corrigée par le RH · ${formatHeures(declaration.hours)} → ${formatHeures(heuresCorrigeesAppliquees)}`,
        subtitle: 'Motif enregistré',
      });
    }

    histItems.push({
      icon: <AlertTriangle size={12} color="#d97706" />,
      title: `Validée · ${formatHeures(heuresRetenues)} transmises au gestionnaire paie`,
      subtitle: 'Automatique',
    });

    histItems.push({
      icon: <Bell size={12} color="#d97706" />,
      title: 'Employé et chef notifiés du résultat',
      subtitle: 'Automatique',
    });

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
          <ArrowLeft size={16} />
          Retour
        </button>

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
          <h1
            style={{
              fontSize: '1.35rem',
              fontWeight: '700',
              color: '#1a2340',
              margin: 0,
            }}
          >
            Déclaration — {declaration.employeeName}
          </h1>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#dcfce7',
              color: '#16a34a',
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
                background: '#22c55e',
                flexShrink: 0,
              }}
            />
            {actionFeedback === 'corrige' ? 'Validé · Corrigée' : 'Validé'}
          </span>
        </div>

        <div
          style={{
            background: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: '10px',
            padding: '1rem 1.5rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
          }}
        >
          <CheckCircle2
            size={18}
            color="#16a34a"
            style={{ flexShrink: 0, marginTop: '0.1rem' }}
          />
          <div>
            <p
              style={{
                fontSize: '0.9rem',
                color: '#15803d',
                fontWeight: '700',
                margin: '0 0 0.2rem',
              }}
            >
              {actionFeedback === 'corrige'
                ? 'Déclaration corrigée et validée'
                : 'Déclaration validée avec succès'}
            </p>
            <p style={{ fontSize: '0.82rem', color: '#16a34a', margin: 0 }}>
              {formatHeures(heuresRetenues)} ont été retenues et transmises au
              gestionnaire paie. L&apos;employé et le chef de service ont été
              notifiés automatiquement.
            </p>
          </div>
        </div>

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
            Résultat de la déclaration
          </h3>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {actionFeedback === 'corrige' && (
              <>
                <ResultCard
                  label="Heures déclarées"
                  value={formatHeures(declaration.hours)}
                  variant="gray"
                />
                <ResultCard
                  label="Heures signalées"
                  value={formatHeures(heuresCorrigeesAppliquees!)}
                  variant="orange"
                />
              </>
            )}
            <ResultCard
              label="Heures retenues / validées"
              value={formatHeures(heuresRetenues)}
              variant="green"
            />
          </div>
        </div>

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
  const btnRetourOT = (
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
        {btnRetourOT}
        <ErrorState error={error} onRetry={refetchDetail} />
      </div>
    );
  }

  if (!declaration) {
    return (
      <div className="db-page">
        {btnRetourOT}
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
  const hasAnnotation = !!(
    declaration.commentaireEmploye || declaration.commentaireChef
  );
  const statutLabel = hasAnnotation
    ? `Annotation · ${getStatutHSLabel(declaration.status)}`
    : getStatutHSLabel(declaration.status);

  const STATUTS_TRAITES = new Set([
    'VALIDE_RH',
    'APPROVED',
    'REJECTED',
    'REJETE',
    'CORRECTED',
    'VALIDATED',
  ]);
  const dejaTraitee = STATUTS_TRAITES.has(declaration.status);

  const typeLabel =
    typeLabels[declaration.rateCode] ?? declaration.rateCode ?? '—';

  /* ── Vue détail (avant action) ───────────────────────────────────────── */
  return (
    <div className="db-page">
      {/* ── Retour ────────────────────────────────────────────────────────── */}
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
            Déclaration — {declaration.employeeName}
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#6b7a99', margin: 0 }}>
            {formatDateLongue(declaration.workDate)}
            {declaration.hours !== undefined && (
              <>
                <span style={{ margin: '0 0.4rem' }}>·</span>
                {formatHeures(declaration.hours)}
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
          {statutLabel}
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
        <InfoCard title="Informations de l'employé">
          <InfoField label="Employé" value={declaration.employeeName} />
          <InfoField label="Matricule" value={declaration.matricule ?? '—'} />
          <InfoField label="Service" value={declaration.service ?? '—'} />
          <InfoField
            label="Date de déclaration"
            value={formatDateCourte(declaration.workDate)}
          />
        </InfoCard>

        <InfoCard title="Détails de la déclaration">
          <InfoField
            label="Nombre d'heures"
            value={
              declaration.hours !== undefined
                ? formatHeures(declaration.hours)
                : '—'
            }
          />
          <InfoField label="Types d'heures" value={typeLabel} />
          <InfoField label="Motif" value={declaration.motif ?? '—'} />
          {declaration.heuresConfirmees !== null &&
            declaration.heuresConfirmees !== undefined && (
              <InfoField
                label="Heures confirmées"
                value={formatHeures(declaration.heuresConfirmees)}
              />
            )}
        </InfoCard>
      </div>

      {/* ── Période ───────────────────────────────────────────────────────── */}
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
            color: '#1a2340',
            margin: '0 0 1rem',
            paddingBottom: '0.75rem',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          Période
        </h3>
        <div
          style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
        >
          <p
            style={{
              fontSize: '0.9rem',
              fontWeight: '600',
              color: '#1a2340',
              margin: 0,
            }}
          >
            {formatDateLongue(declaration.workDate)}
          </p>
          {declaration.hours !== undefined && (
            <p style={{ fontSize: '0.82rem', color: '#6b7a99', margin: 0 }}>
              {formatHeures(declaration.hours)} déclarées
              {declaration.heuresConfirmees !== null &&
              declaration.heuresConfirmees !== undefined
                ? ` · ${formatHeures(declaration.heuresConfirmees)} confirmées`
                : ''}
            </p>
          )}
        </div>
      </div>

      {/* ── Conformité ────────────────────────────────────────────────────── */}
      {declaration.conformity?.detail && (
        <div
          style={{
            background: '#fefce8',
            border: '1px solid #fde68a',
            borderRadius: '10px',
            padding: '1rem 1.5rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.6rem',
          }}
        >
          <AlertCircle
            size={16}
            color="#d97706"
            style={{ flexShrink: 0, marginTop: '0.1rem' }}
          />
          <span
            style={{ fontSize: '0.85rem', color: '#92400e', fontWeight: '500' }}
          >
            {declaration.conformity.detail}
          </span>
        </div>
      )}

      {/* ── Annotation de l'employé ───────────────────────────────────────── */}
      {declaration.commentaireEmploye && (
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
            &ldquo;{declaration.commentaireEmploye}&rdquo;
          </div>
        </div>
      )}

      {/* ── Commentaire du chef de secteur ────────────────────────────────── */}
      {declaration.commentaireChef && (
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
            Commentaire du chef de secteur
          </h3>
          <div
            style={{
              background: '#f0f9ff',
              border: '1px solid #bae6fd',
              borderRadius: '8px',
              padding: '0.9rem 1rem',
              fontSize: '0.875rem',
              color: '#0369a1',
              fontStyle: 'italic',
            }}
          >
            &ldquo;{declaration.commentaireChef}&rdquo;
          </div>
        </div>
      )}

      {/* ── Erreur mutation ───────────────────────────────────────────────── */}
      {(validate.isError || correct.isError) && (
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
          {declaration.commentaireEmploye && (
            <button
              onClick={() => setCorrectionModalOuverte(true)}
              disabled={isPending}
              style={{
                padding: '0.75rem 2rem',
                border: 'none',
                borderRadius: '8px',
                background: isPending ? '#93c5fd' : '#1a3a6b',
                color: '#fff',
                fontSize: '0.9rem',
                fontWeight: '700',
                cursor: isPending ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
                minWidth: '120px',
              }}
            >
              Corriger
            </button>
          )}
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

      {/* ── Modale de correction ─────────────────────────────────────────── */}
      {declaration && (
        <CorrectionHSModal
          open={correctionModalOuverte}
          onClose={() => setCorrectionModalOuverte(false)}
          declaration={declaration}
          onSubmit={handleCorrectionSubmit}
          isPending={correct.isPending || validate.isPending}
          isError={correct.isError}
        />
      )}
    </div>
  );
}
