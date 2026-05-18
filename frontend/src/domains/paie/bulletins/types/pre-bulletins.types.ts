export type PreBulletinStatus =
  | 'Aucune'
  | 'Non-respect des règles'
  | 'Double de déclaration'
  | 'Absence non justifiée'
  | 'Impact paie anormal'
  | 'Incohérence des données'
  | 'Justificatif manquant'
  | "Type d'absence non conforme"
  | 'Données manquantes';

export interface PreBulletinRow {
  agent: string;
  agence: string;
  net: string;
  status: PreBulletinStatus;
}

export const MOCK_PRE_BULLETINS: PreBulletinRow[] = [
  {
    agent: 'NGUELEH KERAWANGLE Jessy',
    agence: 'Franceville',
    net: '312 450 FCFA',
    status: 'Aucune',
  },
  {
    agent: 'ONDO NDONG Armel',
    agence: 'Port-Gentil',
    net: '287 900 FCFA',
    status: 'Aucune',
  },
  {
    agent: "KASSA CAROL N'Zouhe",
    agence: 'Libreville',
    net: '245 600 FCFA',
    status: 'Non-respect des règles',
  },
  {
    agent: 'MBADINGA Steeve',
    agence: 'Oyem',
    net: '208 750 FCFA',
    status: 'Double de déclaration',
  },
  {
    agent: 'MOUKAGNI Mireille',
    agence: 'Lambaréné',
    net: '267 300 FCFA',
    status: 'Absence non justifiée',
  },
  {
    agent: 'AKOUA Jean-Pierre',
    agence: 'Franceville',
    net: '298 750 FCFA',
    status: 'Impact paie anormal',
  },
  {
    agent: 'BIBANG Laura',
    agence: 'Port-Gentil',
    net: '189 400 FCFA',
    status: 'Incohérence des données',
  },
  {
    agent: 'NZOGHE Patrick',
    agence: 'Oyem',
    net: '334 200 FCFA',
    status: 'Justificatif manquant',
  },
  {
    agent: 'MBOUMBA Armelle',
    agence: 'Oyem',
    net: '255 100 FCFA',
    status: "Type d'absence non conforme",
  },
  {
    agent: 'ONDO Marie Joséphine',
    agence: 'Port-Gentil',
    net: '291 450 FCFA',
    status: 'Données manquantes',
  },
];

export function getStatusStyle(status: PreBulletinStatus) {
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
