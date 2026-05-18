export type TypeConge =
  | 'Congé annuel'
  | 'Congé maladie'
  | 'Mise à pied'
  | 'Accident au travail'
  | 'Absence non autorisée non rémunérée'
  | 'Absence autorisée non rémunérée'
  | 'Divers autorisé non rémuneré'
  | 'Congé Maternité'
  | 'Congé Paternité';

export type StatutConge = 'VALIDE_RH' | 'EN_ATTENTE';

export interface HistoriqueCongeApi {
  nom?: string | null;
  prenom?: string | null;
  annee?: number | null;
  jourspris?: number | null;
  joursrestants?: number | null;
  derniereabsence?: string | null;
}

export interface CommentConge {
  id?: number;
  content?: string | null;
  authorname?: string | null;
  createdat?: string | null;
}

export interface DemandeCongeApi {
  id: number;
  employeeid: number;
  employeename: string;
  // Champs détail enrichis (endpoint /v1/chef-secteur/leaves/:id)
  employeeposition?: string | null;
  employeeservice?: string | null;
  absencetype: string;
  startdate: string;
  enddate: string;
  duration?: number | null;
  durationouvrables?: number | null;
  status: string;
  motif?: string | null;
  commentaire?: string | null;
  // Solde congés
  soldedisponible?: number | null;
  soldetotal?: number | null;
  congesprisannee?: number | null;
  // Pièce jointe
  attachmentname?: string | null;
  attachmentid?: string | null;
  // Historique des absences de l'employé
  historique?: HistoriqueCongeApi[] | null;
  // Discussion / commentaires
  comments?: CommentConge[] | null;
}

export interface HistoriqueEntreeConge {
  id: string;
  nom: string;
  prenom: string;
  annee: number;
  joursPris: number;
  joursRestants: number;
  derniereAbsence: string;
}

export interface DemandeConge {
  id: string;
  agentNom: string;
  agentPrenom: string;
  poste: string;
  service: string;
  soldeDisponible: number;
  soldeTotal: number;
  congesPrisAnnee: number;
  type: TypeConge;
  periode: string;
  periodeDetail: string;
  dateDebut: string;
  dateFin: string;
  duree: number;
  dureeOuvrable: number;
  statut: StatutConge;
  motif: string;
  pieceJointe?: string;
  historique: HistoriqueEntreeConge[];
}

export function getStatutCongeLabel(statut: string): string {
  switch (statut) {
    case 'VALIDE_RH':
    case 'APPROVED': return 'Validé RH';
    case 'REJECTED':
    case 'REJETE': return 'Rejeté';
    case 'EN_ATTENTE_RH':
    case 'EN_ATTENTE':
    case 'Nouvelle': return 'En attente';
    default: return statut;
  }
}

export function getStatutCongeStyle(statut: string): {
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
    default:
      return { background: '#fff7ed', color: '#9a3412', dot: '#f97316' };
  }
}

export const MOCK_DEMANDES_CONGES: DemandeConge[] = [
  {
    id: '1',
    agentNom: 'NGUELEH KERAWANGUI',
    agentPrenom: 'Jossy',
    poste: 'Technicien réseau',
    service: 'Exploitation',
    soldeDisponible: 18,
    soldeTotal: 30,
    congesPrisAnnee: 12,
    type: 'Congé annuel',
    periode: '28/11/2025',
    periodeDetail: '28 nov. – 7 déc. 2025',
    dateDebut: '28/11/2025',
    dateFin: '07/12/2025',
    duree: 10,
    dureeOuvrable: 10,
    statut: 'VALIDE_RH',
    motif: 'Repos annuel',
    pieceJointe: 'demande_conge_jossy.pdf',
    historique: [
      { id: 'h1a', nom: 'NGUELEH KERAWANGUI', prenom: 'Jossy', annee: 2025, joursPris: 12, joursRestants: 18, derniereAbsence: 'août 2025' },
      { id: 'h1b', nom: 'NGUELEH KERAWANGUI', prenom: 'Jossy', annee: 2024, joursPris: 20, joursRestants: 10, derniereAbsence: 'nov. 2024' },
    ],
  },
  {
    id: '2',
    agentNom: 'ONDO NDONG',
    agentPrenom: 'Armel',
    poste: 'Ingénieur production',
    service: 'Production',
    soldeDisponible: 22,
    soldeTotal: 30,
    congesPrisAnnee: 8,
    type: 'Congé maladie',
    periode: '10/01/2026',
    periodeDetail: '10 – 17 jan. 2026',
    dateDebut: '10/01/2026',
    dateFin: '17/01/2026',
    duree: 8,
    dureeOuvrable: 6,
    statut: 'VALIDE_RH',
    motif: 'Arrêt maladie prescrit',
    pieceJointe: 'certificat_medical.pdf',
    historique: [
      { id: 'h2a', nom: 'ONDO NDONG', prenom: 'Armel', annee: 2025, joursPris: 8, joursRestants: 22, derniereAbsence: 'sept. 2025' },
    ],
  },
  {
    id: '3',
    agentNom: 'KASSA CAROL',
    agentPrenom: "N'Zouhe",
    poste: 'Chargée RH',
    service: 'RH',
    soldeDisponible: 27,
    soldeTotal: 30,
    congesPrisAnnee: 3,
    type: 'Mise à pied',
    periode: '05/12/2025',
    periodeDetail: '5 – 7 déc. 2025',
    dateDebut: '05/12/2025',
    dateFin: '07/12/2025',
    duree: 3,
    dureeOuvrable: 3,
    statut: 'VALIDE_RH',
    motif: 'Sanction disciplinaire',
    historique: [
      { id: 'h3a', nom: 'KASSA CAROL', prenom: "N'Zouhe", annee: 2025, joursPris: 3, joursRestants: 27, derniereAbsence: 'déc. 2025' },
    ],
  },
  {
    id: '4',
    agentNom: 'MBADINGA',
    agentPrenom: 'Steeve',
    poste: 'Technicien terrain',
    service: 'Technique',
    soldeDisponible: 18,
    soldeTotal: 30,
    congesPrisAnnee: 12,
    type: 'Accident au travail',
    periode: '30/11/2025',
    periodeDetail: '30 nov. – 11 déc. 2025',
    dateDebut: '30/11/2025',
    dateFin: '11/12/2025',
    duree: 12,
    dureeOuvrable: 10,
    statut: 'EN_ATTENTE',
    motif: 'Accident survenu en intervention',
    pieceJointe: 'declaration_accident.pdf',
    historique: [
      { id: 'h4a', nom: 'MBADINGA', prenom: 'Steeve', annee: 2025, joursPris: 12, joursRestants: 18, derniereAbsence: 'nov. 2025' },
    ],
  },
  {
    id: '5',
    agentNom: 'MOUKAGNI',
    agentPrenom: 'Mireille',
    poste: 'Analyste financière',
    service: 'Finance',
    soldeDisponible: 0,
    soldeTotal: 30,
    congesPrisAnnee: 30,
    type: 'Absence non autorisée non rémunérée',
    periode: '22/12/2025',
    periodeDetail: '22 déc. 2025 – 29 mar. 2026',
    dateDebut: '22/12/2025',
    dateFin: '29/03/2026',
    duree: 98,
    dureeOuvrable: 70,
    statut: 'EN_ATTENTE',
    motif: 'Absence sans justificatif',
    historique: [
      { id: 'h5a', nom: 'MOUKAGNI', prenom: 'Mireille', annee: 2025, joursPris: 30, joursRestants: 0, derniereAbsence: 'déc. 2025' },
    ],
  },
  {
    id: '6',
    agentNom: 'AKOUA',
    agentPrenom: 'Jean-Pierre',
    poste: 'Superviseur exploitation',
    service: 'Exploitation',
    soldeDisponible: 14,
    soldeTotal: 30,
    congesPrisAnnee: 16,
    type: 'Absence autorisée non rémunérée',
    periode: '18/11/2025',
    periodeDetail: '18 – 19 nov. 2025',
    dateDebut: '18/11/2025',
    dateFin: '19/11/2025',
    duree: 2,
    dureeOuvrable: 2,
    statut: 'EN_ATTENTE',
    motif: 'Obligation familiale',
    historique: [
      { id: 'h6a', nom: 'AKOUA', prenom: 'Jean-Pierre', annee: 2025, joursPris: 16, joursRestants: 14, derniereAbsence: 'nov. 2025' },
    ],
  },
  {
    id: '7',
    agentNom: 'BIBANG',
    agentPrenom: 'Laura',
    poste: 'Responsable logistique',
    service: 'Logistique',
    soldeDisponible: 26,
    soldeTotal: 30,
    congesPrisAnnee: 4,
    type: 'Divers autorisé non rémuneré',
    periode: '02/01/2026',
    periodeDetail: '2 – 5 jan. 2026',
    dateDebut: '02/01/2026',
    dateFin: '05/01/2026',
    duree: 4,
    dureeOuvrable: 4,
    statut: 'EN_ATTENTE',
    motif: 'Démarches administratives personnelles',
    historique: [
      { id: 'h7a', nom: 'BIBANG', prenom: 'Laura', annee: 2025, joursPris: 4, joursRestants: 26, derniereAbsence: 'jan. 2026' },
    ],
  },
  {
    id: '8',
    agentNom: 'NZOGHE',
    agentPrenom: 'Patrick',
    poste: 'Agent de production',
    service: 'Production',
    soldeDisponible: 15,
    soldeTotal: 30,
    congesPrisAnnee: 15,
    type: 'Congé annuel',
    periode: '26/11/2025',
    periodeDetail: '26 nov. – 10 déc. 2025',
    dateDebut: '26/11/2025',
    dateFin: '10/12/2025',
    duree: 15,
    dureeOuvrable: 13,
    statut: 'VALIDE_RH',
    motif: 'Vacances de fin d\'année',
    pieceJointe: 'demande_conge_patrick.pdf',
    historique: [
      { id: 'h8a', nom: 'NZOGHE', prenom: 'Patrick', annee: 2025, joursPris: 15, joursRestants: 15, derniereAbsence: 'nov. 2025' },
      { id: 'h8b', nom: 'NZOGHE', prenom: 'Patrick', annee: 2024, joursPris: 18, joursRestants: 12, derniereAbsence: 'août 2024' },
    ],
  },
  {
    id: '9',
    agentNom: 'MBOUMBA',
    agentPrenom: 'Armelle',
    poste: 'Gestionnaire paie',
    service: 'RH',
    soldeDisponible: 22,
    soldeTotal: 30,
    congesPrisAnnee: 8,
    type: 'Congé Maternité',
    periode: '24/12/2025',
    periodeDetail: '24 déc. 2025 – 23 mar. 2026',
    dateDebut: '24/12/2025',
    dateFin: '23/03/2026',
    duree: 8,
    dureeOuvrable: 90,
    statut: 'VALIDE_RH',
    motif: 'Congé maternité légal',
    pieceJointe: 'certificat_maternite.pdf',
    historique: [
      { id: 'h9a', nom: 'MBOUMBA', prenom: 'Armelle', annee: 2025, joursPris: 8, joursRestants: 22, derniereAbsence: 'déc. 2025' },
    ],
  },
  {
    id: '10',
    agentNom: 'ONDO',
    agentPrenom: 'Marie Joséphine',
    poste: 'Technicienne exploitation',
    service: 'Exploitation',
    soldeDisponible: 20,
    soldeTotal: 30,
    congesPrisAnnee: 10,
    type: 'Accident au travail',
    periode: '16/01/2026',
    periodeDetail: '16 – 25 jan. 2026',
    dateDebut: '16/01/2026',
    dateFin: '25/01/2026',
    duree: 10,
    dureeOuvrable: 8,
    statut: 'VALIDE_RH',
    motif: 'Accident de travail déclaré',
    pieceJointe: 'declaration_at_marie.pdf',
    historique: [
      { id: 'h10a', nom: 'ONDO', prenom: 'Marie Joséphine', annee: 2025, joursPris: 10, joursRestants: 20, derniereAbsence: 'jan. 2026' },
    ],
  },
];
