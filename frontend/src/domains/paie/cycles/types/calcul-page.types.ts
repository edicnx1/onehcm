export type CalculStatus =
  | 'incomplete'
  | 'ready'
  | 'calculating'
  | 'success'
  | 'anomalies';

export interface CalculHistory {
  status: string;
  date: string;
  par: string;
  employesTraites: string;
  anomalies: string;
}

export interface SimulationAnomaly {
  anomalie: string;
  niveau: string;
  statut: string;
  impact: string;
}

export const MOCK_CALCUL_HISTORY: CalculHistory = {
  status: 'Succès',
  date: 'Novembre 2025',
  par: '23/11/2025 à 14:30 par jean moussavou (Admin paie)',
  employesTraites: '4 478 / 4 500 (99%)',
  anomalies: '3 (2 mineurs / 1 ignorée)',
};

export const MOCK_SIMULATION_ANOMALIES: SimulationAnomaly[] = [
  {
    anomalie: 'Retenue CASI non justifiée',
    niveau: 'Employé',
    statut: 'Critique',
    impact: '+200 000 FCFA',
  },
  {
    anomalie: 'Écart masse salariale +7,2 %',
    niveau: 'Entreprise',
    statut: 'Critique',
    impact: '+85 000 000 FCFA',
  },
];
