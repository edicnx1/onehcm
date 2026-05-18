/* ── Réponse API GET /v1/legal-params/contributions ────────────── */
export interface ContributionRate {
  id?: number;
  code: string;
  labelFr: string;
  ratePct: number;       // taux en pourcentage
  capAmount: number;     // plafond mensuel
  party: string;         // SALARIE | EMPLOYEUR | MIXTE | AUTRE
  baseFormulaCode: string;
  effectiveFrom: string; // ISO date
  effectiveTo?: string;
  isActive?: boolean;
}

/* ── Données formulaire ─────────────────────────────────────────── */
export interface ReferentielFormData {
  code: string;
  labelFr: string;
  organisme: string;
  typeRegle: string;     // → party
  periodicite: string;
  statut: string;
  tauxSalarie: string;   // → ratePct
  tauxEmployeur: string;
  plafondMensuel: string; // → capAmount
  assiette: string;       // → baseFormulaCode
  texteReference: string;
  effectiveFrom: string;
  effectiveTo: string;
}

export const INITIAL_REFERENTIEL_FORM: ReferentielFormData = {
  code: '', labelFr: '', organisme: '', typeRegle: 'SALARIE',
  periodicite: 'MENSUELLE', statut: 'ACTIF',
  tauxSalarie: '', tauxEmployeur: '', plafondMensuel: '',
  assiette: '', texteReference: '',
  effectiveFrom: '', effectiveTo: '',
};

/* ── Conversion formulaire → CreateContributionRateRequest ──────── */
export function toContributionRequest(f: ReferentielFormData) {
  const ratePct = parseFloat(f.tauxSalarie) || parseFloat(f.tauxEmployeur) || 0;
  return {
    code: f.code || null,
    labelFr: f.labelFr || null,
    ratePct,
    capAmount: parseFloat(f.plafondMensuel.replace(/\s/g, '')) || 0,
    party: f.typeRegle || null,
    baseFormulaCode: f.assiette || null,
    effectiveFrom: f.effectiveFrom || new Date().toISOString().slice(0, 10),
    effectiveTo: f.effectiveTo || null,
  };
}

/* ── Conversion API → formulaire (pour édition) ─────────────────── */
export function fromContribution(c: ContributionRate): ReferentielFormData {
  return {
    code: c.code ?? '',
    labelFr: c.labelFr ?? '',
    organisme: '',
    typeRegle: c.party ?? 'SALARIE',
    periodicite: 'MENSUELLE',
    statut: c.isActive === false ? 'INACTIF' : 'ACTIF',
    tauxSalarie: ['SALARIE', 'MIXTE', 'employee', 'mixed'].includes(c.party ?? '') ? String(c.ratePct ?? '') : '',
    tauxEmployeur: ['EMPLOYEUR', 'MIXTE', 'employer', 'mixed'].includes(c.party ?? '') ? String(c.ratePct ?? '') : '',
    plafondMensuel: c.capAmount ? String(c.capAmount) : '',
    assiette: c.baseFormulaCode ?? '',
    texteReference: '',
    effectiveFrom: c.effectiveFrom ?? '',
    effectiveTo: c.effectiveTo ?? '',
  };
}

/* ── Labels lisibles ────────────────────────────────────────────── */
export function partyLabel(party: string): string {
  const map: Record<string, string> = {
    /* Valeurs FR (anciennes) */
    SALARIE: 'Cotisation salariale',
    EMPLOYEUR: 'Cotisation patronale',
    MIXTE: 'Cotisation mixte',
    /* Valeurs EN (retournées par l'API) */
    employee: 'Cotisation salariale',
    employer: 'Cotisation patronale',
    mixed: 'Cotisation mixte',
    AUTRE: 'Autre',
  };
  return map[party] ?? party;
}

/* ── Constantes de filtres ──────────────────────────────────────── */
export const PARTY_OPTIONS = [
  { value: '', label: 'Tous' },
  { value: 'SALARIE', label: 'Cotisation salariale' },
  { value: 'EMPLOYEUR', label: 'Cotisation patronale' },
  { value: 'MIXTE', label: 'Cotisation mixte' },
  { value: 'AUTRE', label: 'Autre' },
];

export const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Tous' },
  { value: 'true', label: 'Actif' },
  { value: 'false', label: 'Inactif' },
];

/* ── Anciens types conservés pour compatibilité ─────────────────── */
export type ReferentielStep = 'LIST' | 'MODAL_INTEGRATE' | 'MODAL_CONFIRM';
export interface ReferentielRow { regle: string; val: string; src: string; date: string; status: 'A jour' | 'Obsolète'; }
export interface ReferentielDocument { label: string; type: 'Word' | 'PDF'; }
