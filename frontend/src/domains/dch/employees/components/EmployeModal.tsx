'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhGestionDesEmployés } from '@/domains/shared/api/generated/sirh/admin-sirh-gestion-des-employés/admin-sirh-gestion-des-employés';
import type { CreateUserRequest } from '@/domains/shared/api/generated/sirh/model';
import {
  EMPLOYE_FORM_TABS,
  INITIAL_EMPLOYE_FORM,
  fromEmployee,
  toCreateUserRequest,
  type EmployeFormData,
  type EmployeFormTab,
} from '../types/employe-form.types';
import { useReferentiels } from '../hooks/useReferentiels';
import { SearchableSelect } from './SearchableSelect';
import { FloatingInput } from '@/components/shared/FloatingInput';
import type { Employee } from '../types/employes.types';

const api = getAdminSirhGestionDesEmployés(axiosInstance);

/* ── Constantes select simples ──────────────────────────────── */
const GENRE_OPTIONS = [
  { value: 'HOMME', label: 'Homme' },
  { value: 'FEMME', label: 'Femme' },
];
const SITUATION_MATRIMONIALE = [
  { value: 'CELIBATAIRE', label: 'Célibataire' },
  { value: 'MARIE', label: 'Marié(e)' },
  { value: 'DIVORCE', label: 'Divorcé(e)' },
  { value: 'VEUF', label: 'Veuf/Veuve' },
];
const TYPE_CONTRAT_OPTIONS = [
  { value: 'CDI', label: 'CDI' },
  { value: 'CDD', label: 'CDD' },
  { value: 'STAGE', label: 'Stage' },
  { value: 'INTERIM', label: 'Intérim' },
];
const MODE_PAIEMENT_OPTIONS = [
  { value: 'VIREMENT', label: 'Virement bancaire' },
  { value: 'CHEQUE', label: 'Chèque' },
  { value: 'ESPECES', label: 'Espèces' },
];
const STATUT_OPTIONS = [
  { value: 'active', label: 'Actif' },
  { value: 'inactive', label: 'Inactif' },
  { value: 'trial', label: "Période d'essai" },
  { value: 'on_leave', label: 'En congé' },
  { value: 'suspended', label: 'Suspendu' },
];

/* ── Alias local pour alléger les appels ─────────────────── */
function FI({ k, label, value, onChange, required, type, disabled }: {
  k: keyof EmployeFormData; label: string; value: string;
  onChange: (k: keyof EmployeFormData, v: string) => void;
  required?: boolean; type?: string; disabled?: boolean;
}) {
  return (
    <FloatingInput
      label={label} value={value} required={required} type={type} disabled={disabled}
      onChange={(v) => onChange(k, v)}
    />
  );
}

/* ── Props du modal ───────────────────────────────────────── */
interface EmployeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editEmployee?: Employee | null;
}

export function EmployeModal({ isOpen, onClose, onSuccess, editEmployee }: EmployeModalProps) {
  const isEdit = !!editEmployee;
  const { categoryOptions, agenceOptions, directionOptions, roleOptions } = useReferentiels();

  const [activeTab, setActiveTab] = useState<EmployeFormTab>(EMPLOYE_FORM_TABS[0]);
  const [form, setForm] = useState<EmployeFormData>(INITIAL_EMPLOYE_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /* Réinitialise le formulaire chaque fois que le modal s'ouvre ou que l'employé change */
  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(EMPLOYE_FORM_TABS[0]);
    setForm(
      editEmployee
        ? fromEmployee(editEmployee as unknown as Record<string, unknown>)
        : INITIAL_EMPLOYE_FORM
    );
  }, [isOpen, editEmployee]);

  if (!isOpen) return null;

  const handleChange = (k: keyof EmployeFormData, v: string) =>
    setForm((prev) => ({ ...prev, [k]: v }));
  const handleBool = (k: keyof EmployeFormData, v: boolean) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const tabIndex   = EMPLOYE_FORM_TABS.indexOf(activeTab);
  const isLastTab  = tabIndex === EMPLOYE_FORM_TABS.length - 1;
  const isFirstTab = tabIndex === 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    /* Validation des champs requis */
    if (!form.matricule.trim()) {
      toast.error('Le matricule est requis. (Onglet Identité)');
      setActiveTab(EMPLOYE_FORM_TABS[0]); return;
    }
    if (!form.nom.trim()) {
      toast.error('Le nom est requis. (Onglet Identité)');
      setActiveTab(EMPLOYE_FORM_TABS[0]); return;
    }
    if (!form.prenom.trim()) {
      toast.error('Le prénom est requis. (Onglet Identité)');
      setActiveTab(EMPLOYE_FORM_TABS[0]); return;
    }
    if (!form.agenceId) {
      toast.error('L\'agence est requise. (Onglet Poste)');
      setActiveTab('Poste'); return;
    }
    if (!form.categorieId) {
      toast.error('La catégorie conventionnelle est requise. (Onglet Poste)');
      setActiveTab('Poste'); return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading(isEdit ? 'Mise à jour…' : "Création de l'employé…");
    try {
      /* Le type généré attend `string | undefined` mais on envoie `null`
         pour que les champs vides soient inclus dans le JSON (pas omis). */
      const payload = toCreateUserRequest(form) as unknown as CreateUserRequest;
      if (isEdit && editEmployee?.id) {
        await api.putV1EmployeesId(editEmployee.id, payload);
        toast.success('Employé mis à jour.', { id: toastId });
      } else {
        await axiosInstance.post('/v1/employees', payload);
        toast.success('Employé créé avec succès.', { id: toastId });
      }
      onSuccess();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        /* Log complet pour debug */
        console.error('[EmployeModal] API error', err.response?.status, JSON.stringify(err.response?.data, null, 2));
        if (err.response?.status === 422) {
          const data = err.response.data as Record<string, unknown>;
          /* Cherche le message d'erreur dans plusieurs formats .NET / Strapi / Express */
          const detail =
            data?.message ??
            data?.error ??
            data?.title ??
            (Array.isArray(data?.errors)
              ? (data.errors as string[]).join(', ')
              : typeof data?.errors === 'object' && data?.errors !== null
                ? Object.values(data.errors as Record<string, string[]>).flat().join(', ')
                : null) ??
            'Données invalides — voir la console pour le détail.';
          toast.error(String(detail), { id: toastId });
        } else {
          toast.error(isEdit ? 'Erreur lors de la mise à jour.' : 'Erreur lors de la création.', { id: toastId });
        }
      } else {
        toast.error('Erreur inattendue.', { id: toastId });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── Styles communs ─────────────────────────────────────── */
  const grid2: React.CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 1rem' };

  /* ── Contenu par onglet ─────────────────────────────────── */
  const renderTab = () => {
    switch (activeTab) {
      case 'Identité':
        return (
          <div>
            <div style={grid2}>
              <FI k="matricule" label="Matricule" value={form.matricule} onChange={handleChange} required disabled={isEdit} />
              <FI k="nom" label="Nom" value={form.nom} onChange={handleChange} required />
              <FI k="prenom" label="Prénom" value={form.prenom} onChange={handleChange} required />
              <FI k="dateNaissance" label="Date de naissance" value={form.dateNaissance} onChange={handleChange} type="date" />
              <FI k="lieuNaissance" label="Lieu de naissance" value={form.lieuNaissance} onChange={handleChange} />
              <FI k="nationalite" label="Nationalité" value={form.nationalite} onChange={handleChange} />
            </div>
            <div style={grid2}>
              <SearchableSelect label="Genre" value={form.genre} onChange={(v) => handleChange('genre', v)} options={GENRE_OPTIONS} />
              <SearchableSelect label="Situation matrimoniale" value={form.situationMatrimoniale} onChange={(v) => handleChange('situationMatrimoniale', v)} options={SITUATION_MATRIMONIALE} />
            </div>
            <div style={{ maxWidth: '50%' }}>
              <FI k="nbEnfants" label="Nombre d'enfants" value={form.nbEnfants} onChange={handleChange} type="number" />
            </div>
          </div>
        );

      case 'Coordonnées':
        return (
          <div style={grid2}>
            <FI k="email" label="Email professionnel" value={form.email} onChange={handleChange} type="email" />
            <FI k="emailPersonnel" label="Email personnel" value={form.emailPersonnel} onChange={handleChange} type="email" />
            <FI k="telephone" label="Téléphone mobile" value={form.telephone} onChange={handleChange} type="tel" />
            <FI k="telephoneFixe" label="Téléphone fixe" value={form.telephoneFixe} onChange={handleChange} type="tel" />
            <div style={{ gridColumn: '1 / -1' }}>
              <FI k="adresse" label="Adresse" value={form.adresse} onChange={handleChange} />
            </div>
            <FI k="ville" label="Ville" value={form.ville} onChange={handleChange} />
            <FI k="contactUrgence" label="Contact d'urgence" value={form.contactUrgence} onChange={handleChange} />
          </div>
        );

      case 'Poste':
        return (
          <div>
            <div style={grid2}>
              <div style={{ gridColumn: '1 / -1' }}>
                <FI k="poste" label="Intitulé du poste" value={form.poste} onChange={handleChange} />
              </div>
              <SearchableSelect label="Catégorie conventionnelle" value={form.categorieId} onChange={(v) => handleChange('categorieId', v)} options={categoryOptions} />
              <SearchableSelect label="Agence / Unité de travail" value={form.agenceId} onChange={(v) => handleChange('agenceId', v)} options={agenceOptions} />
              <SearchableSelect label="Direction / Département" value={form.directionId} onChange={(v) => handleChange('directionId', v)} options={directionOptions} />
              <FI k="managerId" label="ID Manager direct" value={form.managerId} onChange={handleChange} type="number" />
              <FI k="dateEmbauche" label="Date d'embauche" value={form.dateEmbauche} onChange={handleChange} type="date" />
              <SearchableSelect label="Type de contrat" value={form.typeContrat} onChange={(v) => handleChange('typeContrat', v)} options={TYPE_CONTRAT_OPTIONS} />
            </div>
          </div>
        );

      case 'Paie & Administratif':
        return (
          <div style={grid2}>
            <FI k="salaireBase" label="Salaire de base (FCFA)" value={form.salaireBase} onChange={handleChange} type="number" />
            <SearchableSelect label="Mode de paiement" value={form.modePaiement} onChange={(v) => handleChange('modePaiement', v)} options={MODE_PAIEMENT_OPTIONS} />
            <FI k="numeroCNSS" label="N° CNSS salarié" value={form.numeroCNSS} onChange={handleChange} />
            <FI k="numeroCNSSEmployeur" label="N° CNSS employeur" value={form.numeroCNSSEmployeur} onChange={handleChange} />
            <FI k="numeroIFU" label="N° IFU" value={form.numeroIFU} onChange={handleChange} />
            <FI k="numeroCNAMGS" label="N° CNAMGS" value={form.numeroCNAMGS} onChange={handleChange} />
            <div style={{ gridColumn: '1 / -1' }}>
              <SearchableSelect label="Statut" value={form.statut} onChange={(v) => handleChange('statut', v)} options={STATUT_OPTIONS} />
            </div>
          </div>
        );

      case 'Accès système':
        return (
          <div>
            <div style={grid2}>
              <SearchableSelect label="Rôle système" value={form.role} onChange={(v) => handleChange('role', v)} options={roleOptions} />
              <FI k="motDePasseTemporaire" label="Mot de passe temporaire" value={form.motDePasseTemporaire} onChange={handleChange} type="password" />
              <div style={{ gridColumn: '1 / -1' }}>
                <FI k="photoProfileUrl" label="URL de la photo de profil" value={form.photoProfileUrl} onChange={handleChange} />
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#374660', cursor: 'pointer', marginTop: '0.5rem' }}>
              <input
                type="checkbox"
                checked={form.tempPassword}
                onChange={(e) => handleBool('tempPassword', e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              Mot de passe temporaire (l&apos;employé devra le changer à la première connexion)
            </label>
          </div>
        );

      case 'Banque':
        return (
          <div style={grid2}>
            <FI k="banque" label="Banque" value={form.banque} onChange={handleChange} />
            <FI k="rib" label="RIB" value={form.rib} onChange={handleChange} />
            <div style={{ gridColumn: '1 / -1' }}>
              <FI k="iban" label="IBAN" value={form.iban} onChange={handleChange} />
            </div>
          </div>
        );
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Overlay */}
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} onClick={onClose} />

      {/* Modal */}
      <div style={{
        position: 'relative', background: '#fff', borderRadius: '16px',
        width: '95vw', maxWidth: '920px', height: '92vh',
        display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{ padding: '1.25rem 1.75rem', borderBottom: '1px solid #e8edf5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: '700', color: '#1a2340', margin: 0 }}>
              {isEdit ? 'Modifier l\'employé' : 'Ajouter un employé'}
            </h2>
            <p style={{ fontSize: '0.72rem', color: '#6b7a99', margin: '0.15rem 0 0' }}>
              {isEdit ? `Matricule : ${editEmployee?.matricule}` : 'Renseignez les informations du nouvel employé.'}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7a99', display: 'flex', padding: '0.25rem' }}>
            <X size={20} />
          </button>
        </div>

        {/* Tabs — numérotés compacts, sans overflow */}
        <div style={{ display: 'flex', borderBottom: '2px solid #e8edf5', paddingLeft: '1rem', flexShrink: 0 }}>
          {EMPLOYE_FORM_TABS.map((tab, i) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '0.55rem 0.75rem', border: 'none', background: 'none', cursor: 'pointer',
                  fontSize: '0.72rem', fontWeight: active ? '700' : '500', whiteSpace: 'nowrap',
                  color: active ? '#1a2340' : '#9aaccc',
                  borderBottom: active ? '2px solid #1a2340' : '2px solid transparent',
                  marginBottom: '-2px', transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: '0.3rem',
                }}
              >
                <span style={{
                  width: '17px', height: '17px', borderRadius: '50%', fontSize: '0.62rem', fontWeight: '700',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  background: active ? '#1a3a6b' : '#f1f5f9',
                  color: active ? '#fff' : '#6b7a99',
                }}>
                  {i + 1}
                </span>
                {tab}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem 1.75rem' }}>
            {renderTab()}
          </div>

          {/* Footer */}
          <div style={{
            padding: '1rem 1.75rem', borderTop: '1px solid #e8edf5', flexShrink: 0,
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            background: '#fafbfc',
          }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {!isFirstTab && (
                <button
                  type="button"
                  onClick={() => setActiveTab(EMPLOYE_FORM_TABS[tabIndex - 1])}
                  style={{ padding: '0.5rem 1rem', border: '1px solid #d0d7e8', borderRadius: '8px', background: '#fff', fontSize: '0.8rem', color: '#374660', cursor: 'pointer', fontWeight: '600' }}
                >
                  ← Précédent
                </button>
              )}
              {!isLastTab && (
                <button
                  type="button"
                  onClick={() => setActiveTab(EMPLOYE_FORM_TABS[tabIndex + 1])}
                  style={{ padding: '0.5rem 1rem', border: '1px solid #1a3a6b', borderRadius: '8px', background: '#fff', fontSize: '0.8rem', color: '#1a3a6b', cursor: 'pointer', fontWeight: '600' }}
                >
                  Suivant →
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={onClose}
                style={{ padding: '0.5rem 1rem', border: '1px solid #d0d7e8', borderRadius: '8px', background: '#fff', fontSize: '0.8rem', color: '#374660', cursor: 'pointer', fontWeight: '600' }}
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  padding: '0.5rem 1.25rem', border: 'none', borderRadius: '8px',
                  background: isSubmitting ? '#9aaccc' : '#1a3a6b', color: '#fff',
                  fontSize: '0.8rem', fontWeight: '700', cursor: isSubmitting ? 'default' : 'pointer',
                }}
              >
                {isSubmitting ? 'Enregistrement…' : (isEdit ? 'Mettre à jour' : 'Créer l\'employé')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
