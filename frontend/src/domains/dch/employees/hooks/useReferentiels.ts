'use client';

import { useEffect, useState } from 'react';
import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhRéférentiels } from '@/domains/shared/api/generated/sirh/admin-sirh-référentiels/admin-sirh-référentiels';

const api = getAdminSirhRéférentiels(axiosInstance);

export interface RefOption { value: string; label: string; }

interface RefItem { id?: number; nom?: string; libelle?: string; label?: string; code?: string; }

function extractList(raw: unknown): RefItem[] {
  if (Array.isArray(raw)) return raw as RefItem[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as RefItem[];
    if (obj.data && typeof obj.data === 'object') {
      const nested = obj.data as Record<string, unknown>;
      if (Array.isArray(nested.items)) return nested.items as RefItem[];
    }
  }
  return [];
}

/* Supprime le préfixe "[CODE] " que certains endpoints retournent */
function cleanLabel(raw: string): string {
  return raw.replace(/^\[[^\]]*\]\s*/, '').trim() || raw;
}

function toOptions(items: RefItem[]): RefOption[] {
  return items.map((i) => {
    const rawLabel = i.nom ?? i.libelle ?? i.label ?? String(i.id ?? '');
    return {
      value: String(i.id ?? i.code ?? ''),
      label: cleanLabel(rawLabel),
    };
  }).filter((o) => o.value !== '');
}

export function useReferentiels() {
  const [categoryOptions, setCategoryOptions] = useState<RefOption[]>([]);
  const [agenceOptions, setAgenceOptions]     = useState<RefOption[]>([]);
  const [directionOptions, setDirectionOptions] = useState<RefOption[]>([]);
  const [roleOptions, setRoleOptions]         = useState<RefOption[]>([]);
  const [isLoading, setIsLoading]             = useState(true);

  useEffect(() => {
    setIsLoading(true);
    void Promise.allSettled([
      api.getV1ReferentielsCategories()
        .then((r) => setCategoryOptions(toOptions(extractList((r as unknown as { data: unknown }).data)))),
      api.getV1ReferentielsAgences()
        .then((r) => setAgenceOptions(toOptions(extractList((r as unknown as { data: unknown }).data)))),
      axiosInstance.get('/v1/referentiels/directions')
        .then((r) => setDirectionOptions(toOptions(extractList(r.data)))),
      api.getV1ReferentielsRoles()
        .then((r) => {
          const raw = extractList((r as unknown as { data: unknown }).data);
          setRoleOptions(raw.map((i) => ({
            value: String(i.nom ?? i.code ?? i.id ?? ''),
            label: i.libelle ?? i.label ?? i.nom ?? String(i.id ?? ''),
          })).filter((o) => o.value !== ''));
        }),
    ]).finally(() => setIsLoading(false));
  }, []);

  return { categoryOptions, agenceOptions, directionOptions, roleOptions, isLoading };
}
