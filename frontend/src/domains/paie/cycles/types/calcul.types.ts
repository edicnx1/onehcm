export interface CalculInfo {
  status: string;
  dateHeure: string;
  lancePar: string;
  duree: string;
  employesTraites: string;
  pourcentage: string;
}

export interface CalculResume {
  masseSalariale: string;
  variation: string;
  variationMontant: string;
  netMoyen: string;
}

export interface CalculDocuments {
  bulletins: string;
  virement: string;
  rapportAnomalies: string;
  grandLivre: string;
}

export const MOCK_CALCUL_INFO: CalculInfo = {
  status: 'succès',
  dateHeure: '23 / 11 / 2025 à 14 : 30',
  lancePar: 'Jean moussavou (Admin paie)',
  duree: '1 min 48 s',
  employesTraites: '4 500 / 4 500',
  pourcentage: '100 %',
};

export const MOCK_CALCUL_RESUME: CalculResume = {
  masseSalariale: '1 248 750 000 FCFA',
  variation: '+4,8 %',
  variationMontant: '+57 300 000 FCFA',
  netMoyen: '278 450 FCFA',
};

export const MOCK_CALCUL_DOCUMENTS: CalculDocuments = {
  bulletins: '4 500 PDF générés',
  virement: 'Disponible',
  rapportAnomalies: 'Disponible',
  grandLivre: 'Disponible',
};
