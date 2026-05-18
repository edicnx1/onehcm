/* ── Réponse API GET /v1/payroll-items ────────────────────────────── */
export interface PayrollItem {
  /* Champs de base */
  code: string;
  labelFr: string;
  labelEn: string;
  classification: string;
  template: string;
  section: string;
  displayOrder: number;
  printOnPayslip: boolean;
  formulaCode: string;
  legacyCodes: string[];
  isActive?: boolean;
  /* Champs étendus */
  categorieCollege?: string | null;
  description?: string | null;
  baseCalcul?: string | null;
  taux?: number | null;
  montantValeur?: number | null;
  plafond?: number | null;
  seuil?: string | null;
  isIrpp?: boolean;
  isTcs?: boolean;
  isCnss?: boolean;
  isCnamgs?: boolean;
  regleCalcul?: string | null;
  regleMetier?: string | null;
  regleMetierLabel?: string | null;
  parametresAssocies?: string | null;
  referenceLegaleId?: number | null;
  referenceLegaleTitre?: string | null;
}

/* ── Formulaire (tous les champs du POST) ─────────────────────────── */
export interface RubriqueFormData {
  /* Identification */
  code: string;
  labelFr: string;
  labelEn: string;
  classification: string;
  section: string;
  categorieCollege: string;
  displayOrder: string;
  printOnPayslip: boolean;
  /* Règles */
  template: string;
  formulaCode: string;
  regleCalcul: string;
  regleMetier: string;
  regleMetierLabel: string;
  baseCalcul: string;
  /* Paramètres financiers */
  taux: string;
  montantValeur: string;
  plafond: string;
  seuil: string;
  /* Flags légaux */
  isIrpp: boolean;
  isTcs: boolean;
  isCnss: boolean;
  isCnamgs: boolean;
  referenceLegaleId: string;
  /* Divers */
  description: string;
  parametresAssocies: string;
  legacyCodes: string; /* CSV → string[] à l'envoi */
}

export const INITIAL_RUBRIQUE_FORM: RubriqueFormData = {
  code: '', labelFr: '', labelEn: '', classification: '', section: '',
  categorieCollege: '', displayOrder: '0', printOnPayslip: true,
  template: '', formulaCode: '', regleCalcul: '', regleMetier: '',
  regleMetierLabel: '', baseCalcul: '',
  taux: '', montantValeur: '', plafond: '', seuil: '',
  isIrpp: false, isTcs: false, isCnss: false, isCnamgs: false,
  referenceLegaleId: '',
  description: '', parametresAssocies: '', legacyCodes: '',
};

/* ── Conversion formulaire → payload API ─────────────────────────── */
export function toCreateRequest(f: RubriqueFormData) {
  const s   = (v: string) => v.trim() || undefined;
  const n   = (v: string) => v.trim() ? parseFloat(v) : undefined;
  const ni  = (v: string) => v.trim() ? parseInt(v, 10) : undefined;
  const csv = (v: string) => { const a = v.split(',').map(x => x.trim()).filter(Boolean); return a.length ? a : undefined; };

  return {
    code:              f.code.trim(),
    labelFr:           f.labelFr.trim(),
    labelEn:           s(f.labelEn),
    classification:    s(f.classification),
    template:          s(f.template),
    section:           s(f.section),
    displayOrder:      parseInt(f.displayOrder, 10) || 0,
    printOnPayslip:    f.printOnPayslip,
    formulaCode:       s(f.formulaCode),
    legacyCodes:       csv(f.legacyCodes),
    categorieCollege:  s(f.categorieCollege),
    description:       s(f.description),
    baseCalcul:        s(f.baseCalcul),
    taux:              n(f.taux),
    montantValeur:     n(f.montantValeur),
    plafond:           n(f.plafond),
    seuil:             s(f.seuil),
    isIrpp:            f.isIrpp,
    isTcs:             f.isTcs,
    isCnss:            f.isCnss,
    isCnamgs:          f.isCnamgs,
    regleCalcul:       s(f.regleCalcul),
    regleMetier:       s(f.regleMetier),
    regleMetierLabel:  s(f.regleMetierLabel),
    parametresAssocies: s(f.parametresAssocies),
    referenceLegaleId: ni(f.referenceLegaleId),
  };
}

/* ── Mapping API → formulaire ─────────────────────────────────────── */
export function fromApiItem(item: PayrollItem): RubriqueFormData {
  return {
    code:              item.code ?? '',
    labelFr:           item.labelFr ?? '',
    labelEn:           item.labelEn ?? '',
    classification:    item.classification ?? '',
    section:           item.section ?? '',
    categorieCollege:  item.categorieCollege ?? '',
    displayOrder:      String(item.displayOrder ?? 0),
    printOnPayslip:    item.printOnPayslip ?? true,
    template:          item.template ?? '',
    formulaCode:       item.formulaCode ?? '',
    regleCalcul:       item.regleCalcul ?? '',
    regleMetier:       item.regleMetier ?? '',
    regleMetierLabel:  item.regleMetierLabel ?? '',
    baseCalcul:        item.baseCalcul ?? '',
    taux:              item.taux != null ? String(item.taux) : '',
    montantValeur:     item.montantValeur != null ? String(item.montantValeur) : '',
    plafond:           item.plafond != null ? String(item.plafond) : '',
    seuil:             item.seuil ?? '',
    isIrpp:            item.isIrpp ?? false,
    isTcs:             item.isTcs ?? false,
    isCnss:            item.isCnss ?? false,
    isCnamgs:          item.isCnamgs ?? false,
    referenceLegaleId: item.referenceLegaleId != null ? String(item.referenceLegaleId) : '',
    description:       item.description ?? '',
    parametresAssocies: item.parametresAssocies ?? '',
    legacyCodes:       (item.legacyCodes ?? []).join(', '),
  };
}

/* ── Colonnes table ───────────────────────────────────────────────── */
export interface ColumnDef { key: string; label: string; visible: boolean; width?: string; }

export const DEFAULT_COLUMNS: ColumnDef[] = [
  { key: 'code',           label: 'Code',             visible: true,  width: '120px' },
  { key: 'classification', label: 'Classification',   visible: true,  width: '110px' },
  { key: 'labelFr',        label: 'Libellé (FR)',      visible: true,  width: '200px' },
  { key: 'section',        label: 'Section',           visible: true,  width: '110px' },
  { key: 'taux',           label: 'Taux',             visible: true,  width: '70px'  },
  { key: 'template',       label: 'Template',          visible: true,  width: '100px' },
  { key: 'isIrpp',         label: 'IRPP',             visible: true,  width: '55px'  },
  { key: 'isCnss',         label: 'CNSS',             visible: true,  width: '55px'  },
  { key: 'isCnamgs',       label: 'CNAMGS',           visible: true,  width: '70px'  },
  { key: 'legacyCodes',    label: 'Codes légaux',      visible: false, width: '140px' },
  { key: 'displayOrder',   label: 'Ordre',            visible: false, width: '65px'  },
  { key: 'printOnPayslip', label: 'Bulletin',         visible: false, width: '75px'  },
  { key: 'labelEn',        label: 'Libellé (EN)',      visible: false, width: '160px' },
  { key: 'status',         label: 'Statut',           visible: true,  width: '70px'  },
  { key: 'action',         label: 'Action',           visible: true,  width: '80px'  },
];

/* ── Options filtres ──────────────────────────────────────────────── */
export const CLASSIFICATION_OPTIONS = [
  { value: '', label: 'Toutes' },
  { value: 'GAIN', label: 'Gain' },
  { value: 'RETENUE', label: 'Retenue' },
  { value: 'COTISATION', label: 'Cotisation' },
  { value: 'COT_SAL', label: 'Cotisation salariale' },
  { value: 'COT_PATR', label: 'Cotisation patronale' },
  { value: 'CHARGE', label: 'Charge patronale' },
];

export const STATUS_OPTIONS = [
  { value: '', label: 'Tous' },
  { value: 'true', label: 'Actif' },
  { value: 'false', label: 'Inactif' },
];
