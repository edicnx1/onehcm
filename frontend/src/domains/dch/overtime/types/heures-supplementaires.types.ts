export interface EmployeeOption {
  id: number;
  nom: string;
  prenom: string;
  matricule?: string;
  workUnit?: string;
}

export interface OvertimeTypeOption {
  code: string;
  label: string;
}

export interface DeclarationHSApi {
  id: number;
  employeeid: number;
  employeename: string;
  workdate: string;
  ratecode: string;
  hours?: number;
  status: string;
  motif?: string | null;
  commentaire?: string | null;
}

export interface FormDeclarationHS {
  employeeId: number | null;
  workDate: string;
  startTime: string;
  endTime: string;
  rateCode: string;
  motif: string;
}

export function getStatutHSLabel(statut: string): string {
  switch (statut) {
    case 'VALIDE_RH':
    case 'APPROVED': return 'Validé RH';
    case 'REJECTED':
    case 'REJETE': return 'Rejeté';
    case 'CORRECTED': return 'Corrigé';
    case 'EN_ATTENTE_RH':
    case 'EN_ATTENTE':
    case 'Nouvelle': return 'En attente';
    default: return statut;
  }
}

export function getStatutHSStyle(statut: string): {
  background: string;
  color: string;
  dot: string;
} {
  switch (statut) {
    case 'VALIDE_RH':
    case 'APPROVED':
      return { background: '#dcfce7', color: '#166534', dot: '#22c55e' };
    case 'REJECTED':
    case 'REJETE':
      return { background: '#fee2e2', color: '#991b1b', dot: '#ef4444' };
    case 'CORRECTED':
      return { background: '#eff6ff', color: '#1d4ed8', dot: '#3b82f6' };
    case 'EN_ATTENTE_RH':
    case 'EN_ATTENTE':
    case 'Nouvelle':
    default:
      return { background: '#fff7ed', color: '#9a3412', dot: '#f97316' };
  }
}
