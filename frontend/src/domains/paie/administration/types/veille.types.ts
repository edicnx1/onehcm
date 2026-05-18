import type React from 'react';

/* ── Réponse API GET /v1/legal-docs ───────────────────────────── */
export interface LegalDoc {
  id: number;
  titre: string;
  referenceCode?: string;
  type?: string;
  organisme?: string;
  status?: string;
  createdAt?: string;
  datePublication?: string;
  dateEntreeVigueur?: string;
  dateExpiration?: string;
  remplace?: string;
  note?: string;
  uploadedBy?: string;
  validatedBy?: string;
  dateValidation?: string;
  fileUrl?: string;
  fileSize?: string;
}

/* ── Données formulaire import/édition ──────────────────────── */
export interface VeilleFormData {
  titre: string;
  referenceCode: string;
  typeDocument: string;       /* POST: typeDocument */
  organismeEmetteur: string;  /* POST: organismeEmetteur */
  datePublication: string;
  dateVigueur: string;        /* POST: dateVigueur */
  dateExpiration: string;
  idRemplace: string;         /* POST: idRemplace (converti en int) */
  noteObservation: string;    /* POST: noteObservation */
  file: File | null;
}

export const INITIAL_VEILLE_FORM: VeilleFormData = {
  titre: '', referenceCode: '', typeDocument: '', organismeEmetteur: '',
  datePublication: '', dateVigueur: '',
  dateExpiration: '', idRemplace: '', noteObservation: '', file: null,
};

/* ── Normalisation statut API → FR ──────────────────────────── */
const STATUS_FR: Record<string, string> = {
  pending: 'À vérifier', in_progress: 'En cours',
  verified: 'En cours', validated: 'Validé',
  active: 'Validé', archived: 'Archivé',
  on_hold: 'En attente', waiting: 'En attente',
};

export function normalizeDocStatus(s?: string | null): string {
  if (!s) return 'À vérifier';
  return STATUS_FR[s.toLowerCase()] ?? s;
}

/* ── Styles badges ──────────────────────────────────────────── */
export function getDocStatusStyle(status: string): React.CSSProperties {
  switch (status) {
    case 'Nouveau':    return { background: '#3b82f6', color: '#fff' };
    case 'En cours':   return { background: '#dbeafe', color: '#1d4ed8' };
    case 'À vérifier': return { background: '#fef3c7', color: '#b45309' };
    case 'Validé':     return { background: '#173F7A', color: '#fff' };
    case 'Archivé':    return { background: '#f1f5f9', color: '#64748b' };
    case 'En attente': return { background: '#fef9c3', color: '#854d0e' };
    default:           return { background: '#f1f5f9', color: '#64748b' };
  }
}

/* ── Étapes circuit de validation ───────────────────────────── */
export interface ValidationStep {
  label: string;
  sublabel?: string;
  state: 'done' | 'active' | 'pending';
}

export function getValidationSteps(status: string): ValidationStep[] {
  const fr = normalizeDocStatus(status);
  return [
    { label: 'Importé',                  state: 'done' },
    { label: 'Vérifié',                  state: fr === 'À vérifier' ? 'pending' : 'done' },
    { label: 'En attente DRH',           state: fr === 'Validé' || fr === 'Archivé' ? 'done' : fr === 'En cours' ? 'active' : 'pending' },
    { label: 'Validé Gestionnaire Paie', state: fr === 'Validé' ? 'done' : 'pending' },
  ];
}

/* ── Options filtres ────────────────────────────────────────── */
export const DOC_TYPE_OPTIONS = [
  { value: '', label: 'Toutes' },
  { value: 'bareme', label: 'Barème' },
  { value: 'loi', label: 'Loi / Décret' },
  { value: 'convention', label: 'Convention collective' },
  { value: 'circulaire', label: 'Circulaire' },
  { value: 'arrete', label: 'Arrêté' },
];

export const DOC_STATUS_OPTIONS = [
  { value: '', label: 'Tous' },
  { value: 'pending', label: 'À vérifier' },
  { value: 'in_progress', label: 'En cours' },
  { value: 'validated', label: 'Validé' },
  { value: 'archived', label: 'Archivé' },
  { value: 'on_hold', label: 'En attente' },
];

/* ── Données mock (fallback si API non déployée) ─────────────── */
export const MOCK_LEGAL_DOCS: LegalDoc[] = [
  { id: 1, titre: 'Code de Sécurité Sociale', referenceCode: 'Loi n° 001/2018', type: 'Loi / Décret', organisme: 'CNSS Gabon', status: 'validated', dateEntreeVigueur: '2018-01-05', createdAt: '2024-01-10T00:00:00Z' },
  { id: 2, titre: 'Plafond mensuel CNSS 2025', referenceCode: 'Arrêté n° 028/MTEPS', type: 'Arrêté', organisme: 'Ministère du Travail', status: 'in_progress', dateEntreeVigueur: '2024-03-12', createdAt: '2024-03-12T00:00:00Z' },
  { id: 3, titre: 'Durée légale du travail (40h/semaine)', referenceCode: 'Art. 81 Code Travail', type: 'Loi / Décret', organisme: 'Ministère du Travail', status: 'validated', dateEntreeVigueur: '2018-11-29', createdAt: '2024-01-01T00:00:00Z' },
  { id: 4, titre: 'Taux de majoration heures supplémentaires', referenceCode: 'Circ. 012/MTEPS', type: 'Circulaire', organisme: 'Ministère du Travail', status: 'validated', dateEntreeVigueur: '2023-02-15', createdAt: '2024-01-01T00:00:00Z' },
  { id: 5, titre: 'Convention collective SEEG 2022-2025', referenceCode: 'Accord collectif SEEG', type: 'Convention collective', organisme: 'SEEG', status: 'validated', dateEntreeVigueur: '2022-06-01', createdAt: '2022-06-01T00:00:00Z' },
  { id: 6, titre: 'Barème IRPP 2024', referenceCode: 'CGI Barème 2024', type: 'Barème', organisme: 'DGI', status: 'pending', dateEntreeVigueur: '2024-01-01', createdAt: '2024-01-01T00:00:00Z' },
  { id: 7, titre: 'Cotisation CNAMGS (Assurance Maladie)', referenceCode: 'Loi n° 018/2014', type: 'Loi / Décret', organisme: 'CNAMGS', status: 'validated', dateEntreeVigueur: '2024-12-18', createdAt: '2024-12-18T00:00:00Z' },
  { id: 8, titre: 'Indemnité de logement non imposable', referenceCode: 'Instr. fiscale 045/2023', type: 'Circulaire', organisme: 'DGI', status: 'validated', dateEntreeVigueur: '2023-09-10', createdAt: '2023-09-10T00:00:00Z' },
  { id: 9, titre: 'Taux TCS (Taxe sur Conventions de Sommes)', referenceCode: 'Arrêté 007/MEF', type: 'Arrêté', organisme: 'DGI', status: 'on_hold', dateEntreeVigueur: '2025-01-01', createdAt: '2024-12-01T00:00:00Z' },
  { id: 10, titre: 'Grille salariale SEEG 2025', referenceCode: 'Accord SEEG 2025', type: 'Convention collective', organisme: 'SEEG', status: 'in_progress', dateEntreeVigueur: '2025-01-01', createdAt: '2025-01-01T00:00:00Z' },
];

/* ── Anciens types conservés pour compatibilité ─────────────── */
export type VeilleStatus = 'Nouveau' | 'En cours' | 'Validé';
export interface VeilleDocument {
  format: 'PDF' | 'Word'; formatColor: string;
  regle: string; source: string; date: string; status: VeilleStatus;
}
export function getStatusStyle(status: VeilleStatus) {
  switch (status) {
    case 'Nouveau':  return { background: '#3b82f6', color: '#fff' };
    case 'En cours': return { background: '#e0f2fe', color: '#0284c7' };
    case 'Validé':   return { background: '#1a3a6b', color: '#fff' };
    default:         return { background: '#f1f5f9', color: '#64748b' };
  }
}
