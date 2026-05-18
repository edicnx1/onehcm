export type ApprobationType = 'HEURES_SUP' | 'AVIS_EVENEMENT';

/* ── Détail complet d'un employé (GET /v1/rh/employees/{id}) ────── */
export interface RhEmployeeDetail {
  id: number;
  matricule: string;
  nom: string;
  prenom: string | null;
  date_naissance: string | null;
  lieu_naissance: string | null;
  genre: string | null;
  nationalite: string | null;
  situation_matrimoniale: string | null;
  nb_enfants: number | null;
  email: string | null;
  email_personnel: string | null;
  telephone: string | null;
  telephone_fixe: string | null;
  adresse: string | null;
  ville: string | null;
  contact_urgence: string | null;
  photo_profile_url: string | null;
  numero_cnss: string | null;
  numero_cnss_employeur: string | null;
  numero_ifu: string | null;
  numero_cnamgs: string | null;
  poste: string | null;
  categorie_id: number | null;
  agence_id: number | null;
  agence_nom: string | null;
  manager_id: number | null;
  salaire_base: number | null;
  echelon: number | null;
  date_embauche: string | null;
  type_contrat: string | null;
  mode_paiement: string | null;
  status: string | null;
  role: string | null;
  rib: string | null;
  iban: string | null;
  banque: string | null;
  direction_id: number | null;
  categorie: string | null | undefined;
}

/* ── Employés RH (GET /v1/rh/employees) ────────────────────────── */
export interface RhEmployee {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  email: string | null;
  poste: string | null;
  status: string;
  typecontrat: string | null;
  directionid: number | null;
}

export interface RhEmployeesPage {
  items: RhEmployee[];
  total: number;
  totalPages: number;
  page: number;
}

export interface OvertimeConformity {
  status: number;
  detail: string | null;
  monthlyTotalHours: number | null;
  dailyHours: number | null;
  duplicateOvertimeId: number | null;
}

export interface ApprobationOvertimeRaw {
  id: number;
  employeeId: number;
  employeeName: string;
  matricule: string;
  service: string;
  workDate: string;
  rateCode: string;
  hours: number;
  heuresConfirmees: number | null;
  status: string;
  motif: string | null;
  commentaireChef: string | null;
  commentaireEmploye: string | null;
  conformity: OvertimeConformity;
}

export interface ApprobationLeaveRaw {
  id: number;
  employee_id: number;
  employee_name: string;
  matricule: string;
  absence_type: string;
  start_date: string;
  end_date: string;
  days_count: number;
  status: string;
  motif: string | null;
  commentaire_chef?: string | null;
  piece_jointe_blob_id: string | null;
  piece_jointe_filename: string | null;
}

export interface ApprobationItem {
  id: number;
  type: ApprobationType;
  employeename: string;
  detailprincipal: string;
  date: string;
  status: string;
}

export function getStatutApprobationLabel(statut: string): string {
  switch (statut) {
    case 'VALIDE_RH':
    case 'VALIDE':
    case 'Validé':
    case 'APPROVED':
      return 'Validé';
    case 'REJETE':
    case 'REJECTED':
    case 'Rejeté':
      return 'Rejeté';
    case 'CORRECTED':
      return 'Corrigé';
    case 'EN_ATTENTE_RH':
    case 'EN_ATTENTE':
    case 'Nouvelle':
    case 'PENDING':
    default:
      return 'En attente';
  }
}

export function getStatutApprobationStyle(statut: string): {
  background: string;
  color: string;
  dot: string;
} {
  const label = getStatutApprobationLabel(statut);
  switch (label) {
    case 'Validé':
      return { background: '#dcfce7', color: '#166534', dot: '#22c55e' };
    case 'Rejeté':
      return { background: '#fee2e2', color: '#991b1b', dot: '#ef4444' };
    case 'Corrigé':
      return { background: '#eff6ff', color: '#1d4ed8', dot: '#3b82f6' };
    default:
      return { background: '#fff7ed', color: '#9a3412', dot: '#f97316' };
  }
}
