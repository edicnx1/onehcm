import type React from 'react';

/* ── Réponse API GET /v1/company ──────────────────────────────────── */
export interface CompanyProfile {
  id: string | number;
  raisonSociale: string;
  rccm: string;
  nif: string;
  siegeSocial: string;
  secteurActivite: string;
  representantLegal: string;
  telephone: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  createdBy: string;
}

/* ── Données du formulaire (alignées sur CreateCompanyProfileRequest) */
export interface EntrepriseFormData {
  raisonSociale: string;    // Nom complet de l'entreprise
  secteurActivite: string;  // Secteur d'activité / Sigle
  siegeSocial: string;      // Adresse / Siège social
  rccm: string;
  nif: string;              // N° NIF / IFU
  representantLegal: string;
  telephone: string;        // Contact paie
  email: string;
}

export type EntrepriseFormField = {
  key: keyof EntrepriseFormData;
  label: React.ReactNode;
  required?: boolean;
  type?: string;
};

export const INITIAL_ENTREPRISE_FORM: EntrepriseFormData = {
  raisonSociale: '',
  secteurActivite: '',
  siegeSocial: '',
  rccm: '',
  nif: '',
  representantLegal: '',
  telephone: '',
  email: '',
};

/* ── Helpers de conversion ─────────────────────────────────────────── */
export function toCreateRequest(form: EntrepriseFormData) {
  return {
    raisonSociale: form.raisonSociale || null,
    rccm: form.rccm || null,
    nif: form.nif || null,
    siegeSocial: form.siegeSocial || null,
    secteurActivite: form.secteurActivite || null,
    representantLegal: form.representantLegal || null,
    telephone: form.telephone || null,
    email: form.email || null,
  };
}

export function fromApiProfile(p: CompanyProfile): EntrepriseFormData {
  return {
    raisonSociale: p.raisonSociale ?? '',
    secteurActivite: p.secteurActivite ?? '',
    siegeSocial: p.siegeSocial ?? '',
    rccm: p.rccm ?? '',
    nif: p.nif ?? '',
    representantLegal: p.representantLegal ?? '',
    telephone: p.telephone ?? '',
    email: p.email ?? '',
  };
}

/* ── Anciens types conservés (compatibilité EntrepriseRow legacy) ─── */
export interface EntrepriseField {
  key: keyof EntrepriseFormData;
  label: React.ReactNode;
  placeholder: string;
  type?: string;
  icon?: React.ReactNode;
}
