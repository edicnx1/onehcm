export interface EmployeFiche {
  matricule: string;
  nomPrenom: string;
  statut: string;
  dateEmbauche: string;
  agence: string;
  informationsPersonnelles: Record<string, string>;
  coordonnees: Record<string, string>;
  informationsProfessionnelles: Record<string, string>;
}

export const MOCK_EMPLOYE_FICHE: EmployeFiche = {
  matricule: '994834',
  nomPrenom: 'NGUELEH KERAWANGUI Jossy Davin',
  statut: 'Actif',
  dateEmbauche: '15 mars 2024',
  agence: 'Franceville',
  informationsPersonnelles: {
    'Nom (s)': 'NGUELEH KERAWANGUI',
    'Prénom (s)': 'Jossy Davin',
    'Date de naissance': '12/08/1995',
    'Lieu de naissance': 'Franceville',
    Nationalité: 'Gabonaise',
    Sexe: 'Masculin',
    'Situation familiale': 'Marié',
    "Nombre d'enfants": '2',
  },
  coordonnees: {
    'Adresse complète':
      'Quartier Libreville, Rue des Bananiers, Lot 45, Franceville',
    'Téléphone portable': '+241 77 12 34 56',
    'Téléphone fixe': '+241 66 45 78 90',
    'Email professionnel': 'jossy.ngueleh@seeg.ga',
    'Email personnel': 'jossy.davin@gmail.com',
    "Personne à contacter en cas d'urgence":
      'Mme NGUELEH épouse KASSA Carol (épouse) - +241 77 98 76 54',
  },
  informationsProfessionnelles: {
    'Adresse complète':
      'Quartier Libreville, Rue des Bananiers, Lot 45, Franceville',
    'Téléphone portable': '+241 77 12 34 56',
    'Téléphone fixe': '+241 66 45 78 90',
    'Email professionnel': 'jossy.ngueleh@seeg.ga',
    'Email personnel': 'jossy.davin@gmail.com',
    "Personne à contacter en cas d'urgence":
      'Mme NGUELEH épouse KASSA Carol (épouse) - +241 77 98 76 54',
  },
};
