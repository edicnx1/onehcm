/* ── Réponse API GET /v1/employees ────────────────────────────── */
export interface Employee {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  dateNaissance?: string;
  lieuNaissance?: string;
  genre?: string;
  nationalite?: string;
  situationMatrimoniale?: string;
  nbEnfants?: number;

  /* Coordonnées */
  email?: string;
  emailPersonnel?: string;
  telephone?: string;
  telephoneFixe?: string;
  adresse?: string;
  ville?: string;
  contactUrgence?: string;

  /* Poste */
  poste?: string;
  categorieId?: number;
  categorie?: { id: number; nom: string } | string;
  agenceId?: number;
  agence?: { id: number; nom: string } | string;
  directionId?: number;
  direction?: { id: number; nom: string } | string;
  managerId?: number;
  dateEmbauche?: string;
  typeContrat?: string;

  /* Paie & administratif */
  salaireBase?: number;
  modePaiement?: string;
  numeroCNSS?: string;
  numeroCNSSEmployeur?: string;
  numeroIFU?: string;
  numeroCNAMGS?: string;
  statut?: string;
  status?: string; // alias retourné par l'API

  /* Accès */
  role?: string;
  photoProfileUrl?: string;
  motDePasseTemporaire?: string;
  tempPassword?: boolean;

  /* Banque */
  rib?: string;
  iban?: string;
  banque?: string;

  isActive?: boolean;
}

/* ── Helpers d'affichage ───────────────────────────────────────── */
export function getStatusStyle(status: string) {
  switch (status) {
    case 'Actif':              return { background: '#22c55e', color: '#fff' };
    case 'Inactif':            return { background: '#64748b', color: '#fff' };
    case "Période d'essai":    return { background: '#a78bfa', color: '#fff' };
    case 'En congé':           return { background: '#fb923c', color: '#fff' };
    case 'Suspendu':           return { background: '#ef4444', color: '#fff' };
    case 'Licencié':           return { background: '#94a3b8', color: '#fff' };
    case 'Retraité':           return { background: '#e2e8f0', color: '#64748b' };
    case 'À compléter':        return { background: '#bae6fd', color: '#0369a1' };
    default:                   return { background: '#f1f5f9', color: '#64748b' };
  }
}

export function getEmployeeName(e: Employee): string {
  return `${e.prenom ?? ''} ${e.nom ?? ''}`.trim() || e.matricule;
}

export function getAgenceLabel(
  e: Employee,
  agenceMap?: Map<number, string>,
): string {
  /* Objet agence retourné directement par l'API */
  if (e.agence) {
    if (typeof e.agence === 'string') return e.agence;
    return e.agence.nom ?? '—';
  }
  /* Résolution via le référentiel agences */
  if (e.agenceId && agenceMap) {
    return agenceMap.get(e.agenceId) ?? `Agence ${e.agenceId}`;
  }
  if (e.agenceId) return `Agence ${e.agenceId}`;
  return '—';
}

/** @deprecated Utiliser Employee */
export interface EmployeRow {
  mat: string; nom: string; pren: string; mail: string;
  poste: string; agence: string; status: string;
}

export function employeeToRow(e: Employee): EmployeRow {
  return {
    mat: e.matricule ?? '',
    nom: e.nom ?? '',
    pren: e.prenom ?? '',
    mail: e.email ?? '',
    poste: e.poste ?? '',
    agence: getAgenceLabel(e),
    status: e.status ?? e.statut ?? (e.isActive !== false ? 'Actif' : 'Inactif'),
  };
}
