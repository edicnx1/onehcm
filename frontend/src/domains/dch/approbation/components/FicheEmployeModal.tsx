'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Dialog,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/dialog';
import { Dialog as RadixDialog } from 'radix-ui';
import { FileDown, RefreshCw, X } from 'lucide-react';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getCorrespondantRhModuleRh } from '@/domains/shared/api/generated/core-rh/correspondant-rh-module-rh/correspondant-rh-module-rh';
import type { RhEmployeeDetail } from '../types/approbation.types';

const rhApi = getCorrespondantRhModuleRh(axiosInstance);

interface FicheEmployeModalProps {
  open: boolean;
  employeeId: number;
  onClose: () => void;
}

/* ── Helpers ───────────────────────────────────────────────────────── */

const val = (v: string | number | null | undefined, fallback = 'N/A') =>
  v != null && v !== '' ? String(v) : fallback;

const formatDate = (d: string | null | undefined) => {
  if (!d) return 'N/A';
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    }).format(new Date(d));
  } catch { return d; }
};

const formatSalaire = (n: number | null | undefined) =>
  n != null ? new Intl.NumberFormat('fr-FR').format(n) + ' FCFA' : 'N/A';

const nowStr = () =>
  new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date());

/* ── Sidebar ────────────────────────────────────────────────────────── */

function SidebarSection({ title }: { title: string }) {
  return (
    <div style={{
      fontSize: '0.6rem', fontWeight: '700', letterSpacing: '0.1em',
      textTransform: 'uppercase', color: 'rgba(255,255,255,0.55)',
      borderBottom: '1px solid rgba(255,255,255,0.2)',
      paddingBottom: '0.3rem', marginTop: '1rem', marginBottom: '0.55rem',
    }}>
      {title}
    </div>
  );
}

function SidebarRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ marginBottom: '0.5rem' }}>
      <div style={{
        fontSize: '0.54rem', fontWeight: '600', color: 'rgba(255,255,255,0.42)',
        textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.1rem',
      }}>
        {label}
      </div>
      <div style={{ fontSize: '0.76rem', fontWeight: '700', color: '#fff', wordBreak: 'break-word' }}>
        {value}
      </div>
    </div>
  );
}

/* ── Contenu droit ──────────────────────────────────────────────────── */

function ContentSection({ title }: { title: string }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '0.6rem',
      marginBottom: '0.65rem',
    }}>
      <span style={{
        fontSize: '0.68rem', fontWeight: '800', color: '#1a3a6b',
        textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap',
      }}>
        {title}
      </span>
      <div style={{ flex: 1, height: '1px', background: '#dde4ef' }} />
    </div>
  );
}

function ContentRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div style={{ marginBottom: '0.65rem' }}>
      <div style={{
        fontSize: '0.56rem', fontWeight: '600', color: '#94a3b8',
        textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '0.12rem',
      }}>
        {label}
      </div>
      <div style={{
        fontSize: '0.81rem', fontWeight: bold ? '700' : '500',
        color: bold ? '#1a3a6b' : '#1a2340', wordBreak: 'break-word',
      }}>
        {value}
      </div>
    </div>
  );
}

/* ── Composant principal ────────────────────────────────────────────── */

export default function FicheEmployeModal({ open, employeeId, onClose }: FicheEmployeModalProps) {
  const [downloading, setDownloading] = useState(false);

  const { data: emp, isLoading, isError } = useQuery<RhEmployeeDetail>({
    queryKey: ['rh-employee-detail', employeeId],
    queryFn: async () => {
      const res = await rhApi.getV1RhEmployeesId(employeeId);
      return (res as unknown as { data: RhEmployeeDetail }).data;
    },
    enabled: open && employeeId > 0,
    staleTime: 120_000,
  });

  const downloadFiche = async () => {
    setDownloading(true);
    const toastId = toast.loading('Génération du PDF…');
    try {
      const res = await axiosInstance.get(
        `/v1/rh/employees/${employeeId}/fiche-signaletique/pdf`,
        { responseType: 'blob' },
      );
      const blob = new Blob([res.data as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fiche-${emp?.matricule ?? employeeId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Fiche téléchargée.', { id: toastId });
    } catch {
      toast.error('Erreur lors du téléchargement.', { id: toastId });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogPortal>
        <DialogOverlay className="bg-black/50" />
        <RadixDialog.Content
          className="fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
          style={{
            width: '92vw', maxWidth: '920px', maxHeight: '92vh',
            display: 'flex', flexDirection: 'column',
            background: '#fff', borderRadius: '12px',
            boxShadow: '0 20px 64px rgba(0,0,0,0.28)', overflow: 'hidden',
          }}
        >

          {/* ── Barre titre ──────────────────────────────────────────── */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '0.65rem 1.25rem', borderBottom: '1px solid #f1f5f9', flexShrink: 0,
          }}>
            <DialogHeader>
              <DialogTitle style={{ fontSize: '0.88rem', fontWeight: '700', color: '#1a2340' }}>
                Fiche signalétique
              </DialogTitle>
            </DialogHeader>
            <button
              onClick={onClose}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '0.2rem', borderRadius: '4px' }}
            >
              <X size={17} />
            </button>
          </div>

          {/* ── Corps ────────────────────────────────────────────────── */}
          <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>

            {isLoading && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', padding: '3rem 0', flex: 1 }}>
                <RefreshCw size={28} color="#cbd5e1" strokeWidth={1.5} className="animate-spin" />
                <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Chargement de la fiche…</span>
              </div>
            )}

            {isError && (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: '#ef4444', fontSize: '0.85rem', flex: 1 }}>
                Impossible de charger la fiche employé.
              </div>
            )}

            {emp && (
              <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>

                {/* ── Sidebar gauche ───────────────────────────────────── */}
                <div style={{
                  width: '220px', flexShrink: 0,
                  background: 'linear-gradient(180deg, #1a3a6b 0%, #112850 100%)',
                  padding: '1.5rem 1.1rem',
                  overflowY: 'auto',
                  display: 'flex', flexDirection: 'column',
                }}>

                  {/* Logo SEEG */}
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.1rem' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/images/logo/logo-seeg-fichier.png"
                      alt="SEEG"
                      style={{ width: '76px', objectFit: 'contain' }}
                    />
                  </div>
                  {/* Photo agent */}
                  <div style={{
                    border: '1.5px dashed rgba(255,255,255,0.3)',
                    borderRadius: '4px', marginBottom: '0.75rem',
                    overflow: 'hidden', height: '125px',
                    background: 'rgba(255,255,255,0.04)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {emp.photo_profile_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={emp.photo_profile_url}
                        alt={emp.nom}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    ) : (
                      <div style={{
                        fontSize: '0.57rem', fontWeight: '600',
                        color: 'rgba(255,255,255,0.32)', textAlign: 'center',
                        textTransform: 'uppercase', letterSpacing: '0.06em', lineHeight: 1.6,
                      }}>
                        PHOTO<br />DE L&apos;AGENT
                      </div>
                    )}
                  </div>

                  {/* Administration */}
                  <SidebarSection title="Administration" />
                  <SidebarRow label="Matricule Agent" value={val(emp.matricule)} />
                  <SidebarRow label="Statut" value={val(emp.status)} />
                  <SidebarRow label="Rôle système" value={val(emp.role)} />

                  {/* Organismes sociaux */}
                  <SidebarSection title="Organismes sociaux" />
                  <SidebarRow label="N° CNSS" value={val(emp.numero_cnss)} />
                  <SidebarRow label="N° CNSS Employeur" value={val(emp.numero_cnss_employeur)} />
                  <SidebarRow label="N° IFU" value={val(emp.numero_ifu)} />
                  <SidebarRow label="N° CNAMGS" value={val(emp.numero_cnamgs)} />

                  {/* Santé & Urgence */}
                  <SidebarSection title="Santé & Urgence" />
                  <SidebarRow label="Contact d'urgence" value={val(emp.contact_urgence)} />
                </div>

                {/* ── Contenu droit ──────────────────────────────────── */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '1.4rem 1.7rem' }}>

                  {/* Titre document */}
                  <div style={{ marginBottom: '1.25rem' }}>
                    <h2 style={{
                      fontSize: '1.05rem', fontWeight: '900', color: '#1a3a6b',
                      margin: '0 0 0.18rem', textTransform: 'uppercase', letterSpacing: '0.02em',
                    }}>
                      Fiche signalétique de l&apos;agent
                    </h2>
                    <p style={{ fontSize: '0.76rem', color: '#64748b', margin: 0 }}>
                      Société d&apos;Énergie et d&apos;Eau du Gabon
                    </p>
                  </div>

                  {/* État civil & Identité */}
                  <div style={{ marginBottom: '1.1rem' }}>
                    <ContentSection title="État civil & Identité" />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.3rem 1.5rem' }}>
                      <ContentRow label="Nom(s)" value={val(emp.nom)} bold />
                      <ContentRow label="Prénom(s)" value={val(emp.prenom)} bold />
                      <ContentRow label="Date de naissance" value={formatDate(emp.date_naissance)} />
                      <ContentRow label="Lieu de naissance" value={val(emp.lieu_naissance)} />
                      <ContentRow label="Genre" value={val(emp.genre)} />
                      <ContentRow label="Nationalité" value={val(emp.nationalite)} />
                      <ContentRow label="Situation matrimoniale" value={val(emp.situation_matrimoniale)} />
                      <ContentRow label="Nombre d'enfants" value={emp.nb_enfants != null ? String(emp.nb_enfants) : 'N/A'} />
                    </div>
                  </div>

                  {/* Coordonnées */}
                  <div style={{ marginBottom: '1.1rem' }}>
                    <ContentSection title="Coordonnées" />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.3rem 1.5rem' }}>
                      <ContentRow label="E-mail professionnel" value={val(emp.email)} />
                      <ContentRow label="E-mail personnel" value={val(emp.email_personnel)} />
                      <ContentRow label="Téléphone mobile" value={val(emp.telephone)} />
                      <ContentRow label="Téléphone fixe" value={val(emp.telephone_fixe)} />
                      <ContentRow label="Adresse" value={val(emp.adresse)} />
                      <ContentRow label="Ville" value={val(emp.ville)} />
                    </div>
                  </div>

                  {/* Affectation professionnelle */}
                  <div style={{ marginBottom: '1.1rem' }}>
                    <ContentSection title="Affectation professionnelle" />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.3rem 1.5rem' }}>
                      <ContentRow label="Poste occupé" value={val(emp.poste)} bold />
                      <ContentRow label="Type de contrat" value={val(emp.type_contrat)} />
                      <ContentRow label="Date d'embauche" value={formatDate(emp.date_embauche)} />
                      <ContentRow label="Direction / Unité" value={val(emp.agence_nom)} />
                      <ContentRow label="Collège" value={val(emp.categorie)} />
                      <ContentRow label="Échelon" value={val(emp.echelon)} />
                    </div>
                  </div>

                  {/* Rémunération & Banque */}
                  <div style={{ marginBottom: '1.1rem' }}>
                    <ContentSection title="Rémunération & Banque" />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.3rem 1.5rem' }}>
                      <ContentRow label="Salaire de base" value={formatSalaire(emp.salaire_base)} bold />
                      <ContentRow label="Mode de paiement" value={val(emp.mode_paiement)} />
                      <ContentRow label="Banque" value={val(emp.banque)} />
                      <ContentRow label="RIB" value={val(emp.rib)} />
                      <ContentRow label="IBAN" value={val(emp.iban)} />
                    </div>
                  </div>

                  {/* Pied de page document */}
                  <div style={{
                    borderTop: '1px solid #e2e8f0', paddingTop: '0.55rem', marginTop: '0.25rem',
                    display: 'flex', justifyContent: 'space-between',
                    fontSize: '0.57rem', color: '#94a3b8',
                  }}>
                    <span>Direction des Ressources Humaines — SEEG Gabon | Document confidentiel</span>
                    <span>Généré le {nowStr()}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── Footer modal ─────────────────────────────────────────── */}
          <div style={{
            display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.75rem',
            padding: '0.8rem 1.25rem', borderTop: '1px solid #f1f5f9', flexShrink: 0,
          }}>
            <button
              onClick={onClose}
              style={{
                padding: '0.55rem 1.25rem', border: '1px solid #e2e8f0', borderRadius: '6px',
                background: '#fff', color: '#374660', fontWeight: '600',
                fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              Fermer
            </button>
            <button
              onClick={() => { void downloadFiche(); }}
              disabled={!emp || downloading}
              style={{
                padding: '0.55rem 1.25rem', border: 'none', borderRadius: '6px',
                background: !emp || downloading ? '#cbd5e1' : '#1a3a6b',
                color: '#fff', fontWeight: '700', fontSize: '0.82rem',
                cursor: !emp || downloading ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
                display: 'flex', alignItems: 'center', gap: '0.4rem',
              }}
            >
              {downloading
                ? <><RefreshCw size={13} className="animate-spin" /> Génération…</>
                : <><FileDown size={13} /> Télécharger la fiche PDF</>
              }
            </button>
          </div>

        </RadixDialog.Content>
      </DialogPortal>
    </Dialog>
  );
}
