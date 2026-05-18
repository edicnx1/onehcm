/* ── Onglets formulaire ───────────────────────────────────────── */
export const EMPLOYE_FORM_TABS = [
  'Identité',
  'Coordonnées',
  'Poste',
  'Paie & Administratif',
  'Accès système',
  'Banque',
] as const;

export type EmployeFormTab = (typeof EMPLOYE_FORM_TABS)[number];

/* ── Données formulaire (alignées sur le payload API) ────────── */
export interface EmployeFormData {
  /* Tab 1 — Identité */
  matricule: string;
  nom: string;
  prenom: string;
  dateNaissance: string;
  lieuNaissance: string;
  genre: string;
  nationalite: string;
  situationMatrimoniale: string;
  nbEnfants: string;

  /* Tab 2 — Coordonnées */
  email: string;
  emailPersonnel: string;
  telephone: string;
  telephoneFixe: string;
  adresse: string;
  ville: string;
  contactUrgence: string;

  /* Tab 3 — Poste */
  poste: string;
  categorieId: string;
  agenceId: string;
  directionId: string;
  managerId: string;
  dateEmbauche: string;
  typeContrat: string;

  /* Tab 4 — Paie & Administratif */
  salaireBase: string;
  modePaiement: string;
  numeroCNSS: string;
  numeroCNSSEmployeur: string;
  numeroIFU: string;
  numeroCNAMGS: string;
  statut: string;

  /* Tab 5 — Accès système */
  role: string;
  motDePasseTemporaire: string;
  tempPassword: boolean;
  photoProfileUrl: string;

  /* Tab 6 — Banque */
  rib: string;
  iban: string;
  banque: string;
}

export const INITIAL_EMPLOYE_FORM: EmployeFormData = {
  matricule: '', nom: '', prenom: '', dateNaissance: '', lieuNaissance: '',
  genre: '', nationalite: '', situationMatrimoniale: '', nbEnfants: '',
  email: '', emailPersonnel: '', telephone: '', telephoneFixe: '',
  adresse: '', ville: '', contactUrgence: '',
  poste: '', categorieId: '', agenceId: '', directionId: '', managerId: '',
  dateEmbauche: '', typeContrat: '',
  salaireBase: '', modePaiement: '', numeroCNSS: '', numeroCNSSEmployeur: '',
  numeroIFU: '', numeroCNAMGS: '', statut: 'active',
  role: '', motDePasseTemporaire: '', tempPassword: true, photoProfileUrl: '',
  rib: '', iban: '', banque: '',
};

/* ── Conversion formulaire → payload API ─────────────────────── */
export function toCreateUserRequest(f: EmployeFormData) {
  /** Chaîne trimée → undefined si vide (undefined est omis du JSON) */
  const s   = (v: string): string | undefined => v.trim() || undefined;
  /** Float → undefined si invalide */
  const num = (v: string): number | undefined => { const x = parseFloat(v); return isFinite(x) ? x : undefined; };
  /** Int → undefined si invalide */
  const int = (v: string): number | undefined => { const x = parseInt(v, 10); return isFinite(x) ? x : undefined; };

  return {
    /* ── Identité ──────────────────────────────────────────── */
    matricule:              f.matricule.trim(),
    nom:                    f.nom.trim(),
    prenom:                 f.prenom.trim(),
    dateNaissance:          s(f.dateNaissance),
    lieuNaissance:          s(f.lieuNaissance),
    genre:                  s(f.genre),
    nationalite:            s(f.nationalite),
    situationMatrimoniale:  s(f.situationMatrimoniale),
    nbEnfants:              int(f.nbEnfants) ?? 0,

    /* ── Coordonnées ──────────────────────────────────────── */
    email:          s(f.email),
    emailPersonnel: s(f.emailPersonnel),
    telephone:      s(f.telephone),
    telephoneFixe:  s(f.telephoneFixe),
    adresse:        s(f.adresse),
    ville:          s(f.ville),
    contactUrgence: s(f.contactUrgence),

    /* ── Poste ─────────────────────────────────────────────── */
    poste:        s(f.poste),
    categorieId:  int(f.categorieId),
    agenceId:     int(f.agenceId),
    directionId:  int(f.directionId),
    managerId:    int(f.managerId),
    dateEmbauche: s(f.dateEmbauche),
    typeContrat:  s(f.typeContrat),

    /* ── Paie & Administratif ──────────────────────────────── */
    salaireBase:          num(f.salaireBase) ?? 0,
    modePaiement:         s(f.modePaiement),
    numeroCNSS:           s(f.numeroCNSS),
    numeroCNSSEmployeur:  s(f.numeroCNSSEmployeur),
    numeroIFU:            s(f.numeroIFU),
    numeroCNAMGS:         s(f.numeroCNAMGS),
    statut:               s(f.statut) ?? 'active',

    /* ── Accès système ─────────────────────────────────────── */
    role:                 s(f.role),
    motDePasseTemporaire: s(f.motDePasseTemporaire),
    tempPassword:         f.tempPassword,
    photoProfileUrl:      s(f.photoProfileUrl),

    /* ── Banque ─────────────────────────────────────────────── */
    rib:    s(f.rib),
    iban:   s(f.iban),
    banque: s(f.banque),
  };
}

/* ── Normalise genre (l'API peut retourner "1"/"2" ou "HOMME"/"FEMME") ─ */
function normalizeGenre(v: unknown): string {
  const s = v != null ? String(v).trim() : '';
  const up = s.toUpperCase();
  if (s === '1' || up === 'M' || up === 'HOMME' || up === 'MASCULIN' || up === 'MALE') return 'HOMME';
  if (s === '2' || up === 'F' || up === 'FEMME'  || up === 'FÉMININ' || up === 'FEMININ' || up === 'FEMALE') return 'FEMME';
  return s;
}

/* ── Remplit le formulaire depuis un Employee existant ─────── */
export function fromEmployee(e: Record<string, unknown>): EmployeFormData {
  const str = (v: unknown) => (v != null ? String(v) : '');
  return {
    matricule:            str(e.matricule),
    nom:                  str(e.nom),
    prenom:               str(e.prenom),
    dateNaissance:        str(e.dateNaissance),
    lieuNaissance:        str(e.lieuNaissance),
    genre:                normalizeGenre(e.genre),
    nationalite:          str(e.nationalite),
    situationMatrimoniale: str(e.situationMatrimoniale),
    nbEnfants:            str(e.nbEnfants),
    email:                str(e.email),
    emailPersonnel:       str(e.emailPersonnel),
    telephone:            str(e.telephone),
    telephoneFixe:        str(e.telephoneFixe),
    adresse:              str(e.adresse),
    ville:                str(e.ville),
    contactUrgence:       str(e.contactUrgence),
    poste:                str(e.poste),
    categorieId:          str(e.categorieId),
    agenceId:             str(e.agenceId),
    directionId:          str(e.directionId),
    managerId:            str(e.managerId),
    dateEmbauche:         str(e.dateEmbauche),
    typeContrat:          str(e.typeContrat),
    salaireBase:          str(e.salaireBase),
    modePaiement:         str(e.modePaiement),
    numeroCNSS:           str(e.numeroCNSS),
    numeroCNSSEmployeur:  str(e.numeroCNSSEmployeur),
    numeroIFU:            str(e.numeroIFU),
    numeroCNAMGS:         str(e.numeroCNAMGS),
    statut:               str(e.statut ?? e.status),
    role:                 str(e.role),
    motDePasseTemporaire: str(e.motDePasseTemporaire),
    tempPassword:         Boolean(e.tempPassword),
    photoProfileUrl:      str(e.photoProfileUrl),
    rib:                  str(e.rib),
    iban:                 str(e.iban),
    banque:               str(e.banque),
  };
}
