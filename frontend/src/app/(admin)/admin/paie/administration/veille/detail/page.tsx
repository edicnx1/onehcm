'use client';

import React, { Suspense } from 'react';
import {
  ArrowLeft, CheckCircle2, Clock, FileText, Download,
  Loader2, AlertCircle, GitMerge, ShieldCheck,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';

/* ── Type réponse GET /v1/regulatory-watch/{id} ──────────────── */
interface VeilleDetail {
  id: number;
  titre?: string | null;
  referenceCode?: string | null;
  typeDocument?: string | null;
  organismeEmetteur?: string | null;
  datePublication?: string | null;
  dateVigueur?: string | null;
  dateExpiration?: string | null;
  idRemplace?: number | null;
  noteObservation?: string | null;
  noteConfigurateur?: string | null;
  status?: string | null;
  sizeBytes?: number | null;
  uploadedAt?: string | null;
  uploadedBy?: string | null;
  demandeIntegrationAt?: string | null;
  validePar1?: string | null;
  valideAt1?: string | null;
  validePar2?: string | null;
  valideAt2?: string | null;
  fileUrl?: string | null;
  comments?: unknown[];
}

/* ── Helpers ─────────────────────────────────────────────────── */
function fmtDate(d?: string | null): string {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return d; }
}

function fmtDateTime(d?: string | null): string {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
  } catch { return d; }
}

function fmtSize(bytes?: number | null): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

const STATUS_BADGE: Record<string, { bg: string; text: string; dot: string }> = {
  NOUVEAU:                { bg: '#dbeafe', text: '#1d4ed8', dot: '#3b82f6' },
  EN_ATTENTE_INTEGRATION: { bg: '#fef3c7', text: '#92400e', dot: '#f59e0b' },
  TRANSMIS:               { bg: '#fef3c7', text: '#92400e', dot: '#f59e0b' },
  VALIDE:                 { bg: '#dcfce7', text: '#166534', dot: '#22c55e' },
  ARCHIVE:                { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8' },
};

function StatusBadge({ status }: { status?: string | null }) {
  const s = (status ?? '').toUpperCase();
  const style = STATUS_BADGE[s] ?? { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8' };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: style.bg, color: style.text, padding: '0.3rem 0.85rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: '700' }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: style.dot, flexShrink: 0 }} />
      {status ?? '—'}
    </span>
  );
}

/* ── Étape du circuit ────────────────────────────────────────── */
function Step({ n, label, sub, done, active }: {
  n: number; label: string; sub?: string | null; done: boolean; active?: boolean;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem', width: '140px' }}>
      <div style={{
        width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: done ? '#22c55e' : active ? '#fef3c7' : '#f1f5f9',
        color: done ? '#fff' : active ? '#d97706' : '#94a3b8',
        border: active ? '2px solid #fde68a' : 'none',
        boxShadow: done ? '0 4px 12px rgba(34,197,94,0.25)' : 'none',
        transition: 'all 0.3s',
      }}>
        {done ? <CheckCircle2 size={20} /> : active ? <Clock size={20} /> : <span style={{ fontSize: '0.85rem', fontWeight: '700' }}>{n}</span>}
      </div>
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontSize: '0.72rem', fontWeight: '700', color: done || active ? '#1a2340' : '#94a3b8', margin: 0 }}>{label}</p>
        <p style={{ fontSize: '0.65rem', color: '#94a3b8', margin: '0.15rem 0 0' }}>{sub ? fmtDate(sub) : '—'}</p>
      </div>
    </div>
  );
}

function Connector({ done }: { done: boolean }) {
  return (
    <div style={{ width: 80, height: 2, background: done ? '#22c55e' : '#e2e8f0', marginBottom: '2rem', transition: 'background 0.3s', flexShrink: 0 }} />
  );
}

function InfoRow({ label, value, link, onClickLink }: {
  label: string; value?: string | null; link?: boolean; onClickLink?: () => void;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1.5rem', borderBottom: '1px solid #f8fafc' }}>
      <span style={{ fontSize: '0.8rem', fontWeight: '500', color: '#6b7a99' }}>{label}</span>
      <span
        onClick={link ? onClickLink : undefined}
        style={{ fontSize: '0.82rem', fontWeight: '600', color: link ? '#173F7A' : '#1a2340', cursor: link ? 'pointer' : 'default', textDecoration: link ? 'underline' : 'none' }}
      >
        {value || '—'}
      </span>
    </div>
  );
}

/* ── Composant principal ─────────────────────────────────────── */
function DetailContent() {
  const router      = useRouter();
  const searchParams = useSearchParams();
  const rawId       = searchParams.get('id');
  const docId       = rawId ? parseInt(rawId, 10) : null;

  const [doc,     setDoc]     = React.useState<VeilleDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error,   setError]   = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!docId) { router.push('/admin/paie/administration/veille'); return; }

    axiosInstance.get<VeilleDetail>(`/v1/regulatory-watch/${docId}`)
      .then((res) => setDoc(res.data))
      .catch(() => setError('Impossible de charger le document.'))
      .finally(() => setLoading(false));
  }, [docId, router]);

  const handleDownload = async () => {
    if (!docId) return;
    try {
      const res = await axiosInstance.get(`/v1/regulatory-watch/${docId}/file`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([(res as unknown as { data: BlobPart }).data]));
      const a   = document.createElement('a');
      a.href = url; a.download = `${doc?.titre ?? 'document'}`; a.click();
      URL.revokeObjectURL(url);
    } catch { /* silencieux */ }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <Loader2 size={28} className="animate-spin" style={{ color: '#173F7A' }} />
    </div>
  );

  if (error || !doc) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem', color: '#94a3b8' }}>
      <AlertCircle size={32} />
      <p style={{ fontSize: '0.9rem', fontWeight: '500' }}>{error ?? 'Document introuvable'}</p>
      <button onClick={() => router.back()} style={{ fontSize: '0.82rem', color: '#173F7A', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '600' }}>
        ← Retour
      </button>
    </div>
  );

  /* ── État du circuit ─── */
  const step1Done = !!doc.uploadedAt;
  const step2Done = !!doc.demandeIntegrationAt;
  const step3Done = !!doc.valideAt1;
  const step4Done = !!doc.valideAt2;
  const step2Active = step1Done && !step2Done;
  const step3Active = step2Done && !step3Done;
  const step4Active = step3Done && !step4Done;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '2rem 2.5rem', background: '#f8fafc', minHeight: '100vh', fontFamily: 'inherit' }}>

      {/* Retour */}
      <button onClick={() => router.back()} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7a99', fontSize: '0.85rem', fontWeight: '600', width: 'fit-content' }}>
        <ArrowLeft size={18} /> Retour
      </button>

      {/* Header */}
      <div style={{ background: '#fff', borderRadius: '16px', padding: '1.5rem 2rem', border: '1px solid #e8edf5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: 48, height: 48, background: '#eff6ff', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <FileText size={24} style={{ color: '#173F7A' }} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#1a2340', margin: 0, letterSpacing: '-0.02em' }}>
              {doc.titre ?? '—'}
            </h1>
            <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: '0.2rem 0 0' }}>
              {doc.referenceCode ?? '—'}
              {doc.typeDocument ? ` · ${doc.typeDocument}` : ''}
              {doc.organismeEmetteur ? ` · ${doc.organismeEmetteur}` : ''}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <StatusBadge status={doc.status} />
          <button onClick={handleDownload}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#173F7A', color: '#fff', border: 'none', borderRadius: '8px', padding: '0.55rem 1rem', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer' }}>
            <Download size={14} /> Télécharger
          </button>
        </div>
      </div>

      {/* Circuit de validation */}
      <div style={{ background: '#fff', borderRadius: '16px', padding: '1.75rem 2rem', border: '1px solid #e8edf5' }}>
        <h2 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#1a2340', margin: '0 0 1.75rem' }}>Circuit de validation</h2>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '0' }}>
          <Step n={1} label="Importé"            sub={doc.uploadedAt}             done={step1Done} />
          <Connector done={step2Done} />
          <Step n={2} label="Intégration"        sub={doc.demandeIntegrationAt}   done={step2Done} active={step2Active} />
          <Connector done={step3Done} />
          <Step n={3} label="Validation 1"       sub={doc.valideAt1}              done={step3Done} active={step3Active} />
          <Connector done={step4Done} />
          <Step n={4} label="Validation finale"  sub={doc.valideAt2}              done={step4Done} active={step4Active} />
        </div>
      </div>

      {/* Deux colonnes */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>

        {/* Identification */}
        <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e8edf5', overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ fontSize: '0.88rem', fontWeight: '700', color: '#1a2340', margin: 0 }}>Identification</h3>
          </div>
          <InfoRow label="Référence"          value={doc.referenceCode} />
          <InfoRow label="Type de document"   value={doc.typeDocument} />
          <InfoRow label="Organisme émetteur" value={doc.organismeEmetteur} />
          <InfoRow label="Date de publication" value={fmtDate(doc.datePublication)} />
          <InfoRow label="Date de vigueur"    value={fmtDate(doc.dateVigueur)} />
          <InfoRow label="Date d'expiration"  value={fmtDate(doc.dateExpiration)} />
          <InfoRow label="ID remplace"        value={doc.idRemplace ? String(doc.idRemplace) : undefined} />
        </div>

        {/* Traçabilité */}
        <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e8edf5', overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ fontSize: '0.88rem', fontWeight: '700', color: '#1a2340', margin: 0 }}>Import & Traçabilité</h3>
          </div>
          <InfoRow label="Importé le"               value={fmtDateTime(doc.uploadedAt)} />
          <InfoRow label="Importé par"              value={doc.uploadedBy} />
          <InfoRow label="Demande intégration le"   value={fmtDateTime(doc.demandeIntegrationAt)} />
          <InfoRow label="Validé par (1)"           value={doc.validePar1} />
          <InfoRow label="Date validation 1"        value={fmtDateTime(doc.valideAt1)} />
          <InfoRow label="Validé par (final)"       value={doc.validePar2} />
          <InfoRow label="Date validation finale"   value={fmtDateTime(doc.valideAt2)} />
          <InfoRow label="Taille fichier"           value={fmtSize(doc.sizeBytes)} />
          <InfoRow label="Fichier"
            value={doc.titre ? `${doc.titre} — Télécharger` : undefined}
            link={!!doc.fileUrl}
            onClickLink={handleDownload}
          />
        </div>
      </div>

      {/* Notes */}
      {(doc.noteObservation || doc.noteConfigurateur) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          {doc.noteObservation && (
            <div style={{ background: '#fff', borderRadius: '16px', padding: '1.5rem', border: '1px solid #e8edf5' }}>
              <h3 style={{ fontSize: '0.8rem', fontWeight: '700', color: '#9aaccc', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.75rem' }}>Note / Observation</h3>
              <p style={{ fontSize: '0.85rem', color: '#374660', lineHeight: '1.6', margin: 0 }}>{doc.noteObservation}</p>
            </div>
          )}
          {doc.noteConfigurateur && (
            <div style={{ background: '#fff', borderRadius: '16px', padding: '1.5rem', border: '1px solid #e8edf5' }}>
              <h3 style={{ fontSize: '0.8rem', fontWeight: '700', color: '#9aaccc', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.75rem' }}>Note configurateur</h3>
              <p style={{ fontSize: '0.85rem', color: '#374660', lineHeight: '1.6', margin: 0, fontStyle: 'italic' }}>{doc.noteConfigurateur}</p>
            </div>
          )}
        </div>
      )}

      {/* Actions footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '2rem' }}>
        <button style={{ padding: '0.75rem 2rem', background: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '10px', fontSize: '0.85rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} /> Rejeter
        </button>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {!doc.demandeIntegrationAt && (
            <button style={{ padding: '0.75rem 1.5rem', background: '#eff6ff', color: '#173F7A', border: '1px solid #bfdbfe', borderRadius: '10px', fontSize: '0.85rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <GitMerge size={16} /> Demander intégration
            </button>
          )}
          <button style={{ padding: '0.75rem 2rem', background: '#173F7A', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '0.85rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={16} /> Valider
          </button>
        </div>
      </div>
    </div>
  );
}

export default function VeilleDetailPage() {
  return (
    <Suspense fallback={
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <Loader2 size={28} className="animate-spin" style={{ color: '#173F7A' }} />
      </div>
    }>
      <DetailContent />
    </Suspense>
  );
}
