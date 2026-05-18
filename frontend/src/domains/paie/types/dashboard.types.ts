export interface KpiCard {
  label: string;
  value: string;
  variation?: string;
  icon?: string;
}

export interface ActeurProgress {
  badge: string;
  label: string;
  desc: string;
  status: string;
  color: string;
  bg: string;
  statusBg?: string;
  statusColor?: string;
  progress: number;
}

export interface Activity {
  action: string;
  time: string;
  isBlue?: boolean;
}

export interface Jalon {
  label: string;
  date: string;
  status: 'done' | 'active' | 'pending';
  color: string;
}

export const MOCK_KPI_CARDS: KpiCard[] = [
  {
    label: 'Statut du cycle',
    value: 'Ouvert',
    variation: '+20%vs mois précédents',
  },
  {
    label: 'Employés actifs',
    value: '4 487 / 4 500',
    variation: '(99,7%)',
  },
  {
    label: 'Acteurs notifiés',
    value: '',
  },
  {
    label: 'Date limite saisie',
    value: '',
  },
];

export const MOCK_ACTEURS_PROGRESS: ActeurProgress[] = [
  {
    badge: 'DSI',
    label: 'DSI - Fichiers.txt',
    desc: 'En attente',
    status: 'À faire',
    color: '#22c55e',
    bg: '#dcfce7',
    progress: 0,
  },
  {
    badge: 'CS',
    label: 'Chef de Secteur - RIA / AE',
    desc: '4 / 8 Secteurs',
    status: 'À faire',
    color: '#22c55e',
    bg: '#dcfce7',
    progress: 50,
  },
  {
    badge: 'RH',
    label: 'Correspondant RH - RIA / AE',
    desc: '0 / 12 entités',
    status: 'À faire',
    color: '#3b82f6',
    bg: '#dbeafe',
    progress: 0,
  },
  {
    badge: 'SI',
    label: 'Admin SIRH - Intégration',
    desc: 'En attente DSI',
    status: 'Bloqué',
    color: '#eab308',
    bg: '#fef08a',
    statusBg: '#fee2e2',
    statusColor: '#ef4444',
    progress: 0,
  },
];

export const MOCK_ACTIVITIES: Activity[] = [
  {
    action: 'Activation de 12 nouveaux employés',
    time: "Il y'a 2 heures",
    isBlue: true,
  },
  {
    action: 'Import du fichier SINGA Novembre 2025',
    time: "Il y'a 5 heures",
    isBlue: true,
  },
  {
    action: 'Modification de la convention collective',
    time: 'Hier 11:15',
  },
  {
    action: "3 fichiers Assur Auto en erreur d'import",
    time: 'Hier 11:15',
    isBlue: true,
  },
  {
    action: 'Validation de 45 demandes de congé',
    time: 'Hier 11:15',
  },
  {
    action: 'Import du fichier SINGA Novembre 2025',
    time: "Il y'a 5 heures",
    isBlue: true,
  },
  {
    action: 'Mise à jour légale',
    time: 'Hier 11:15',
    isBlue: true,
  },
  {
    action: 'Validation de 45 demandes de congé',
    time: 'Hier 11:15',
  },
];

export const MOCK_JALONS: Jalon[] = [
  {
    label: 'Ouverture',
    date: '18 Mars',
    status: 'done',
    color: '#22c55e',
  },
  {
    label: 'Collecte',
    date: '≤ 15 Avril',
    status: 'active',
    color: '#f97316',
  },
  {
    label: 'Calcul',
    date: '16-20 Avril',
    status: 'pending',
    color: '#64748b',
  },
  {
    label: 'Signature',
    date: '21-24 Avril',
    status: 'pending',
    color: '#64748b',
  },
  {
    label: 'Clôture',
    date: '25-30 Avril',
    status: 'pending',
    color: '#64748b',
  },
];

export const MOCK_ADMIN_KPI_CARDS: KpiCard[] = [
  {
    label: 'Employés Totaux',
    value: '1 248 750 000 FCFA',
    variation: '+20%vs mois précédents',
  },
  {
    label: 'Employés à Activer',
    value: '4 487 / 4 500',
    variation: '850 (99,7%)',
  },
  {
    label: 'Mises à jour légales en attente',
    value: '',
  },
  {
    label: "Fichiers externes en attente d'intégration",
    value: '',
  },
];

export const MOCK_ALERTES = [
  'Référentiels légaux obsolètes',
  'Employés sans RIB valide',
  'Fichiers SINGA / Assur Auto en erreur',
  'Rubriques de paie inactives',
  "Employés en période d'essai arrivant à échéance",
];

export const MOCK_ACCES_RAPIDE = [
  'Rubrique de paie',
  'Référentiels légaux et réglementaires',
  'Profil entreprise',
  'Gestion des employés',
  'Veille légale et réglementaire ( base documentaire)',
  'Intégration des données',
];
