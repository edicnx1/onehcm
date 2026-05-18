/**
 * Domaine Employé | Sous-domaine Profil
 * Types et interfaces pour la gestion du profil employé
 */

/**
 * Interface représentant le profil complet d'un employé
 * Utilisée pour la consultation du profil dans le dashboard employé
 */
export interface EmployeeProfile {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  dateNaissance: string | null;
  lieuNaissance: string | null;
  nationalite: string | null;
  situationMatrimoniale: string | null;
  nbEnfants: number;
  contactUrgence: string | null;
  photoProfileUrl: string | null;
  email: string;
  telephone: string | null;
  adresse: string | null;
  ville: string | null;
  poste: string;
  categorieId: number;
  agenceId: number;
  managerId: number | null;
  dateEmbauche: string | null;
  typeContrat: string | null;
  salaireBase: number;
  numeroCNSS: string | null;
  numeroCNSSEmployeur?: string | null;
  numeroCNAMGS: string | null;
  modePaiement: string | null;
  rib: string | null;
  banque: string | null;
  role: string;
  status: string;
  genre?: string | null;
  telephoneFixe?: string | null;
  emailPersonnel?: string | null;
  echelon?: string | null;
  direction?: string | null;
  categorie?: string | null;
  college?: string | null;
  nombrePartsFiscales?: string | null;
  heureLegaleTravail?: string | null;
  situationFiscale?: string | null;
  numeroIFU?: string | null;
  iban?: string | null;
  numeroCompte?: string | null;
  agenceBancaire?: string | null;
  
  // Champs supplémentaires optionnels
  anciennete?: string | null;
  province?: string | null;
  commune?: string | null;
  siege?: string | null;
  isActive?: boolean;
  
  // Alias pour la compatibilité avec les composants existants
  firstName?: string;
  lastName?: string;
  avatar?: string | null;
  agence?: string;
}

/**
 * Interface pour mettre à jour le profil personnel (infos modifiables par l'employé)
 * Basée sur UpdateProfileRequest du backend
 */
export interface UpdateProfileRequest {
  telephone?: string | null;
  adresse?: string | null;
  ville?: string | null;
}

/**
 * État du chargement du profil
 */
export interface EmployeeProfileState {
  profile: EmployeeProfile | null;
  isLoading: boolean;
  error: string | null;
}
