export interface VerificationRow {
  agent: string;
  agence: string;
  type: string;
  detail: string;
  date: string;
  status: string;
}

export const MOCK_VERIFICATION_ROWS: VerificationRow[] = [
  {
    agent: 'NGUELEH KERAWAN',
    agence: 'Franceville',
    type: "Avis d'Événement",
    detail: 'Maladie 3 jours',
    date: '28/11/2025',
    status: 'Aucune',
  },
  {
    agent: 'ONDO NDONG Armel',
    agence: 'Port-Gentil',
    type: 'Heures Supplémentaires',
    detail: '12 h HS déclarées',
    date: '28/11/2025',
    status: 'Aucune',
  },
  {
    agent: "KASSA CAROL N'Zouhe",
    agence: 'Libreville',
    type: "Avis d'Événement",
    detail: 'Congé maladie 5 jours',
    date: '28/11/2025',
    status: 'Non-respect des règles',
  },
  {
    agent: 'MBADINGA Steeve',
    agence: 'Oyem',
    type: 'Heures Supplémentaires',
    detail: '8 h HS déclarées',
    date: '28/11/2025',
    status: 'Double de déclaration',
  },
  {
    agent: 'MOUKAGNI Mireille',
    agence: 'Lambaréné',
    type: "Avis d'Événement",
    detail: 'Absence injustifiée',
    date: '28/11/2025',
    status: 'Absence non justifiée',
  },
  {
    agent: 'AKOUA Jean-Pierre',
    agence: 'Franceville',
    type: 'Heures Supplémentaires',
    detail: '12 h HS déclarées',
    date: '28/11/2025',
    status: 'Impact paie anormal',
  },
  {
    agent: 'BIBANG Laura',
    agence: 'Libreville',
    type: 'Heures Supplémentaires',
    detail: 'Absence injustifiée',
    date: '28/11/2025',
    status: 'Incohérence des données',
  },
  {
    agent: 'NZOGHE Patrick',
    agence: 'Franceville',
    type: "Avis d'Événement",
    detail: '8 h HS déclarées',
    date: '28/11/2025',
    status: 'Justificatif manquant',
  },
  {
    agent: 'MBOUMBA Armelle',
    agence: 'Oyem',
    type: 'Heures Supplémentaires',
    detail: 'Congé maladie 5 jours',
    date: '28/11/2025',
    status: "Type d'absence non conforme",
  },
  {
    agent: 'ONDO Marie Joséphine',
    agence: 'Lambaréné',
    type: "Avis d'Événement",
    detail: 'Maladie 3 jours',
    date: '28/11/2025',
    status: 'Données manquantes',
  },
];

export function getStatusStyle(status: string) {
  if (status === 'Aucune') {
    return { background: '#22c55e', color: '#fff' };
  }
  if (
    status.includes('Données manquantes') ||
    status.includes('Impact paie anormal') ||
    status.includes('Double de déclaration')
  ) {
    return { background: '#f59e0b', color: '#fff' };
  }
  return { background: '#ef4444', color: '#fff' };
}
