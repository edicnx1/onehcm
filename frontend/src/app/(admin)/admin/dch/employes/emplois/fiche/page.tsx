'use client';

import { Suspense, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, FileDown, Pencil } from 'lucide-react';

import { useEmployeFiche } from '@/domains/dch/employees/hooks/useEmployeFiche';
import { useReferentiels } from '@/domains/dch/employees/hooks/useReferentiels';
import { getStatusStyle, getAgenceLabel } from '@/domains/dch/employees/types/employes.types';
import { EmployeModal } from '@/domains/dch/employees/components/EmployeModal';

/* ── Section card ─────────────────────────────────────────────── */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e8edf5', borderRadius: '12px', padding: '1.5rem', marginBottom: '1rem' }}>
      <h2 style={{ fontSize: '0.72rem', fontWeight: '700', color: '#374660', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid #f1f5f9', margin: '0 0 1rem' }}>
        {title}
      </h2>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid #f8fafc' }}>
      <span style={{ fontSize: '0.75rem', color: '#6b7a99', fontWeight: '500' }}>{label}</span>
      <span style={{ fontSize: '0.78rem', color: '#1a2340', fontWeight: '600', textAlign: 'right', maxWidth: '55%' }}>
        {value != null && value !== '' ? String(value) : <span style={{ color: '#c4cdd8' }}>—</span>}
      </span>
    </div>
  );
}

/* ── Contenu ──────────────────────────────────────────────────── */
function FicheContent() {
  const params = useSearchParams();
  const router = useRouter();
  const id = parseInt(params.get('id') ?? '0', 10);
  const { employee: emp, isLoading, error, refetch, downloadPdf } = useEmployeFiche(id || null);
  const { agenceOptions } = useReferentiels();
  const agenceMap = new Map(agenceOptions.map((o) => [parseInt(o.value, 10), o.label]));
  const [editOpen, setEditOpen] = useState(false);

  if (isLoading) return (
    <div className="db-page">
      <div style={{ background: '#fff', borderRadius: '12px', padding: '3rem', textAlign: 'center', color: '#9aaccc', border: '1px solid #e8edf5', fontSize: '0.85rem' }}>
        Chargement de la fiche…
      </div>
    </div>
  );

  if (error || !emp) return (
    <div className="db-page">
      <div style={{ background: '#fff', borderRadius: '12px', padding: '3rem', textAlign: 'center', border: '1px solid #e8edf5' }}>
        <p style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: '1rem' }}>{error ?? 'Employé introuvable.'}</p>
        <button onClick={() => router.back()} style={{ border: 'none', background: '#1a3a6b', color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem' }}>
          Retour
        </button>
      </div>
    </div>
  );

  const fullName  = `${emp.prenom ?? ''} ${emp.nom ?? ''}`.trim();
  const avatarUrl = emp.photoProfileUrl
    ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName || 'E')}&background=1a3a6b&color=fff&size=128`;
  const status     = emp.status ?? emp.statut ?? (emp.isActive !== false ? 'Actif' : 'Inactif');
  const statusStyle = getStatusStyle(status);
  const dirLabel   = emp.direction
    ? (typeof emp.direction === 'object' ? emp.direction.nom : emp.direction)
    : '—';

  return (
    <div className="db-page">
      {/* Nav bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <button
          onClick={() => router.push('/admin/dch/employes/emplois')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.82rem', color: '#6b7a99', fontWeight: '600' }}
        >
          <ArrowLeft size={15} /> Retour à la liste
        </button>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => void downloadPdf()}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', background: '#fff', color: '#1a3a6b', border: '1px solid #1a3a6b', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer' }}
          >
            <FileDown size={13} /> Fiche signalétique (PDF)
          </button>
          <button
            onClick={() => setEditOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', background: '#1a3a6b', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer' }}
          >
            <Pencil size={13} /> Modifier
          </button>
        </div>
      </div>

      {/* Header card */}
      <div style={{ background: '#fff', border: '1px solid #e8edf5', borderRadius: '12px', padding: '1.75rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ width: '72px', height: '72px', borderRadius: '50%', overflow: 'hidden', flexShrink: 0, border: '3px solid #e8edf5' }}>
          <Image
            src={avatarUrl} alt={fullName} width={72} height={72}
            style={{ objectFit: 'cover', width: '100%', height: '100%' }}
            onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName || 'E')}&background=1a3a6b&color=fff&size=128`; }}
          />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#1a2340', margin: 0 }}>{fullName || '—'}</h1>
            <span style={{ ...statusStyle, padding: '0.2rem 0.7rem', borderRadius: '20px', fontSize: '0.7rem', fontWeight: '700' }}>{status}</span>
          </div>
          <p style={{ fontSize: '0.8rem', color: '#6b7a99', margin: '0.25rem 0 0' }}>
            {emp.poste ?? '—'} · Mat.&nbsp;<strong style={{ color: '#1a2340' }}>{emp.matricule}</strong>
          </p>
          {emp.email && <p style={{ fontSize: '0.75rem', color: '#9aaccc', margin: '0.1rem 0 0' }}>{emp.email}</p>}
        </div>
        <div style={{ textAlign: 'right', fontSize: '0.72rem', color: '#9aaccc', flexShrink: 0 }}>
          <div>Agence&nbsp;: <strong style={{ color: '#374660' }}>{getAgenceLabel(emp, agenceMap)}</strong></div>
          {emp.directionId && <div>Direction&nbsp;: <strong style={{ color: '#374660' }}>{dirLabel}</strong></div>}
          {emp.dateEmbauche && <div>Embauché le&nbsp;: <strong style={{ color: '#374660' }}>{new Date(emp.dateEmbauche).toLocaleDateString('fr-FR')}</strong></div>}
          {emp.typeContrat && <div>Contrat&nbsp;: <strong style={{ color: '#374660' }}>{emp.typeContrat}</strong></div>}
        </div>
      </div>

      {/* Grille 2 colonnes */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 1rem' }}>
        <div>
          <Section title="Identité">
            <Row label="Matricule"                value={emp.matricule} />
            <Row label="Nom"                      value={emp.nom} />
            <Row label="Prénom"                   value={emp.prenom} />
            <Row label="Date de naissance"        value={emp.dateNaissance ? new Date(emp.dateNaissance).toLocaleDateString('fr-FR') : null} />
            <Row label="Lieu de naissance"        value={emp.lieuNaissance} />
            <Row label="Genre"                    value={emp.genre} />
            <Row label="Nationalité"              value={emp.nationalite} />
            <Row label="Situation matrimoniale"   value={emp.situationMatrimoniale} />
            <Row label="Nombre d'enfants"         value={emp.nbEnfants} />
          </Section>

          <Section title="Coordonnées">
            <Row label="Email professionnel"  value={emp.email} />
            <Row label="Email personnel"      value={emp.emailPersonnel} />
            <Row label="Téléphone mobile"     value={emp.telephone} />
            <Row label="Téléphone fixe"       value={emp.telephoneFixe} />
            <Row label="Adresse"              value={emp.adresse} />
            <Row label="Ville"                value={emp.ville} />
            <Row label="Contact d'urgence"    value={emp.contactUrgence} />
          </Section>

          <Section title="Accès système">
            <Row label="Rôle"             value={emp.role} />
            <Row label="Mot de passe"     value={emp.motDePasseTemporaire ? '••••••••' : undefined} />
          </Section>
        </div>

        <div>
          <Section title="Informations professionnelles">
            <Row label="Poste"             value={emp.poste} />
            <Row label="Agence"            value={getAgenceLabel(emp, agenceMap)} />
            <Row label="Direction"         value={dirLabel} />
            <Row label="Date d'embauche"   value={emp.dateEmbauche ? new Date(emp.dateEmbauche).toLocaleDateString('fr-FR') : null} />
            <Row label="Type de contrat"   value={emp.typeContrat} />
          </Section>

          <Section title="Paie & Administratif">
            <Row label="Salaire de base"      value={emp.salaireBase != null ? `${Number(emp.salaireBase).toLocaleString('fr-FR')} FCFA` : null} />
            <Row label="Mode de paiement"     value={emp.modePaiement} />
            <Row label="N° CNSS salarié"      value={emp.numeroCNSS} />
            <Row label="N° CNSS employeur"    value={emp.numeroCNSSEmployeur} />
            <Row label="N° IFU"               value={emp.numeroIFU} />
            <Row label="N° CNAMGS"            value={emp.numeroCNAMGS} />
          </Section>

          <Section title="Informations bancaires">
            <Row label="Banque"  value={emp.banque} />
            <Row label="RIB"     value={emp.rib} />
            <Row label="IBAN"    value={emp.iban} />
          </Section>
        </div>
      </div>

      {/* Modal modification */}
      <EmployeModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSuccess={refetch}
        editEmployee={emp}
      />
    </div>
  );
}

export default function FicheEmployePage() {
  return (
    <Suspense fallback={<div className="db-page" style={{ padding: '3rem', textAlign: 'center', color: '#9aaccc', fontSize: '0.85rem' }}>Chargement…</div>}>
      <FicheContent />
    </Suspense>
  );
}
