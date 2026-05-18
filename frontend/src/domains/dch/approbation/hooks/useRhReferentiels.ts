'use client';

import { useQueries } from '@tanstack/react-query';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getCorrespondantRhRéférentiels } from '@/domains/shared/api/generated/core-rh/correspondant-rh-référentiels/correspondant-rh-référentiels';

const refApi = getCorrespondantRhRéférentiels(axiosInstance);

export type SelectOption = { value: string; label: string };

type RawItem = Record<string, unknown>;

function extractItems(res: unknown): RawItem[] {
  const data = (res as { data?: unknown })?.data;
  if (Array.isArray(data)) return data as RawItem[];
  if (data && typeof data === 'object') {
    const values = Object.values(data as Record<string, unknown>);
    const arr = values.find(Array.isArray);
    if (arr) return arr as RawItem[];
  }
  return [];
}

/* Parseur universel basé sur le format { id, label } retourné par l'API */
function toOpts(items: RawItem[]): SelectOption[] {
  const seen = new Set<string>();
  return items
    .map((item): SelectOption | null => {
      if (!item || typeof item !== 'object') return null;
      const id =
        item.id !== undefined && item.id !== null ? String(item.id) : null;
      if (!id) return null;
      if (seen.has(id)) return null;
      seen.add(id);
      const label = String(
        item.label ?? item.libelle ?? item.nom ?? item.name ?? id
      );
      return { value: id, label };
    })
    .filter((o): o is SelectOption => o !== null);
}

/* Table de normalisation des noms de banques (variantes API → forme canonique) */
const BANK_CANONICAL: Record<string, string> = {
  bgfi: 'BGFI Bank',
  bgfibank: 'BGFI Bank',
  'bgfi bank': 'BGFI Bank',
  bicig: 'BICIG',
  ecobank: 'Ecobank',
  ugb: 'UGB',
  'union gabonaise de banque': 'UGB',
  uba: 'UBA',
  'united bank for africa': 'UBA',
  sodec: 'SODEC',
  orabank: 'Orabank',
  bsic: 'BSIC Gabon',
  'bsic gabon': 'BSIC Gabon',
  afriland: 'Afriland First Bank',
  'afriland first bank': 'Afriland First Bank',
};

function normalizeBanques(items: RawItem[]): SelectOption[] {
  const seen = new Set<string>();
  return items
    .map((item): SelectOption | null => {
      if (!item || typeof item !== 'object') return null;
      const raw = String(
        item.label ?? item.libelle ?? item.nom ?? item.name ?? ''
      ).trim();
      if (!raw) return null;
      const key = raw.toLowerCase().replace(/\s+/g, ' ');
      const canonical =
        BANK_CANONICAL[key] ??
        BANK_CANONICAL[raw.toLowerCase().replace(/[^a-z]/g, '')] ??
        raw;
      if (seen.has(canonical)) return null;
      seen.add(canonical);
      return { value: canonical, label: canonical };
    })
    .filter((o): o is SelectOption => o !== null);
}

/* Pour les champs où l'API attend le libellé (pas l'ID) — ex: poste */
function toOptsByLabel(items: RawItem[]): SelectOption[] {
  const seen = new Set<string>();
  return items
    .map((item): SelectOption | null => {
      if (!item || typeof item !== 'object') return null;
      const label = String(
        item.label ?? item.libelle ?? item.nom ?? item.name ?? ''
      ).trim();
      if (!label) return null;
      if (seen.has(label)) return null;
      seen.add(label);
      return { value: label, label };
    })
    .filter((o): o is SelectOption => o !== null);
}

/* ── Fallbacks statiques (si l'API ne répond pas encore) ─────────── */

const FB_GENRES: SelectOption[] = [
  { value: 'Homme', label: 'Homme' },
  { value: 'Femme', label: 'Femme' },
  { value: 'Autre', label: 'Autre' },
];

const FB_NATIONALITES: SelectOption[] = [
  'Gabonaise',
  'Camerounaise',
  'Congolaise (Brazzaville)',
  'Congolaise (RDC)',
  'Française',
  'Sénégalaise',
  'Ivoirienne',
  'Malienne',
  'Tchadienne',
  'Centrafricaine',
  'Équato-guinéenne',
  'Nigériane',
  'Béninoise',
  'Togolaise',
  'Autre',
].map((v) => ({ value: v, label: v }));

const FB_SITUATIONS: SelectOption[] = [
  'Célibataire',
  'Fiancé(e)',
  'Marié(e)',
  'Divorcé(e)',
  'Veuf(ve)',
].map((v) => ({ value: v, label: v }));

const FB_CONTRATS: SelectOption[] = [
  'CDI',
  'CDD',
  'Stage',
  'Intérim',
  'Alternance',
].map((v) => ({ value: v, label: v }));

const FB_MODES_PAIEMENT: SelectOption[] = [
  { value: 'VIREMENT', label: 'Virement bancaire' },
  { value: 'CHEQUE', label: 'Chèque' },
  { value: 'ESPECES', label: 'Espèces' },
];

const FB_BANQUES: SelectOption[] = [
  { value: 'BGFI Bank', label: 'BGFI Bank' },
  { value: 'BICIG', label: 'BICIG' },
  { value: 'Ecobank', label: 'Ecobank' },
  { value: 'UGB', label: 'UGB — Union Gabonaise de Banque' },
  { value: 'UBA', label: 'UBA — United Bank for Africa' },
  { value: 'SODEC', label: 'SODEC' },
  { value: 'Orabank', label: 'Orabank' },
  { value: 'BSIC Gabon', label: 'BSIC Gabon' },
  { value: 'Afriland First Bank', label: 'Afriland First Bank' },
];

const FB_ECHELONS: SelectOption[] = Array.from({ length: 14 }, (_, i) => ({
  value: String(i + 1),
  label: `Échelon ${i + 1}`,
}));

/* ── Hook principal ──────────────────────────────────────────────── */

export function useRhReferentiels(enabled = false) {
  const results = useQueries({
    queries: [
      {
        queryKey: ['ref', 'jobs'],
        queryFn: () => refApi.getV1RhReferentielsJobs(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'categories'],
        queryFn: () => refApi.getV1RhReferentielsCategories(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'agences'],
        queryFn: () => refApi.getV1RhReferentielsAgences(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'directions'],
        queryFn: () => refApi.getV1RhReferentielsDirections(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'managers'],
        queryFn: () => refApi.getV1RhReferentielsManagers(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'contract-types'],
        queryFn: () => refApi.getV1RhReferentielsContractTypes(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'payment-modes'],
        queryFn: () => refApi.getV1RhReferentielsPaymentModes(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'genders'],
        queryFn: () => refApi.getV1RhReferentielsGenders(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'nationalities'],
        queryFn: () => refApi.getV1RhReferentielsNationalities(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'marital'],
        queryFn: () => refApi.getV1RhReferentielsMaritalStatuses(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'banques'],
        queryFn: () => refApi.getV1RhReferentielsBanques(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
      {
        queryKey: ['ref', 'echelons'],
        queryFn: () => refApi.getV1RhReferentielsEchelons(),
        staleTime: 300_000,
        retry: false,
        enabled,
      },
    ],
  });

  const [
    jobs,
    categories,
    agences,
    directions,
    managers,
    contractTypes,
    paymentModes,
    genders,
    nationalities,
    marital,
    banques,
    echelons,
  ] = results;

  const isLoading = results.some((r) => r.isLoading);

  const apiGenres = toOpts(extractItems(genders.data));
  const apiNationalites = toOpts(extractItems(nationalities.data));
  const apiSituations = toOpts(extractItems(marital.data));
  const apiContrats = toOpts(extractItems(contractTypes.data));
  const apiModesPaiement = toOpts(extractItems(paymentModes.data));
  const apiBanques = normalizeBanques(extractItems(banques.data));
  const apiEchelons = toOpts(extractItems(echelons.data));

  return {
    isLoading,
    optPostes: toOptsByLabel(extractItems(jobs.data)),
    optCategories: toOpts(extractItems(categories.data)),
    optAgences: toOpts(extractItems(agences.data)),
    optDirections: toOpts(extractItems(directions.data)),
    optManagers: toOpts(extractItems(managers.data)),
    optContrats: apiContrats.length ? apiContrats : FB_CONTRATS,
    optModesPaiement: apiModesPaiement.length
      ? apiModesPaiement
      : FB_MODES_PAIEMENT,
    optGenres: apiGenres.length ? apiGenres : FB_GENRES,
    optNationalites: apiNationalites.length ? apiNationalites : FB_NATIONALITES,
    optSituations: apiSituations.length ? apiSituations : FB_SITUATIONS,
    optBanques: apiBanques.length ? apiBanques : FB_BANQUES,
    optEchelons: apiEchelons.length ? apiEchelons : FB_ECHELONS,
  };
}
