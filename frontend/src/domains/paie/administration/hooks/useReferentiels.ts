'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhParamètresLégaux } from '@/domains/shared/api/generated/sirh/admin-sirh-paramètres-légaux/admin-sirh-paramètres-légaux';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import type { ContributionRate } from '../types/referentiels.types';

const api = getAdminSirhParamètresLégaux(axiosInstance);
const PAGE_SIZE = 10;

interface Pagination { page: number; total: number; totalPages: number; }
interface Filters { search: string; party: string; isActive: string; }

function parseList(raw: unknown): { items: ContributionRate[]; total: number } {
  if (Array.isArray(raw)) return { items: raw as ContributionRate[], total: raw.length };
  const env = raw as Record<string, unknown>;
  const items = Array.isArray(env?.data) ? (env.data as ContributionRate[]) : [];
  const total = typeof (env?.pagination as Record<string, unknown>)?.total === 'number'
    ? ((env.pagination as Record<string, number>).total) : items.length;
  return { items, total };
}

export function useReferentiels() {
  const router = useRouter();
  const { logout } = useAuthStore();

  const [items, setItems] = useState<ContributionRate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState<Filters>({ search: '', party: '', isActive: '' });
  const searchRef = useRef<NodeJS.Timeout | null>(null);

  const handle401 = (err: unknown) => {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      logout(); router.push('/login'); return true;
    }
    return false;
  };

  const fetchItems = useCallback(async (page: number, f: Filters) => {
    setIsLoading(true); setError(null);
    try {
      const params: Record<string, unknown> = {};
      if (f.party) params.party = f.party;
      if (f.isActive !== '') params.active = f.isActive === 'true';
      const res = await api.getV1LegalParamsContributions(params as Parameters<typeof api.getV1LegalParamsContributions>[0]);
      let { items: data, total } = parseList((res as unknown as { data: unknown }).data);
      // Filtrage local sur search (pas de param search dans l'API)
      if (f.search) {
        const q = f.search.toLowerCase();
        data = data.filter((r) =>
          r.code?.toLowerCase().includes(q) || r.labelFr?.toLowerCase().includes(q)
        );
        total = data.length;
      }
      const start = (page - 1) * PAGE_SIZE;
      setItems(data.slice(start, start + PAGE_SIZE));
      setPagination({ page, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
    } catch (err) {
      if (!handle401(err)) setError('Impossible de charger les référentiels.');
    } finally { setIsLoading(false); }
  }, [logout, router]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { void fetchItems(1, filters); }, [fetchItems]); // eslint-disable-line

  const goToPage = (page: number) => void fetchItems(page, filters);

  const handleSearch = (value: string) => {
    const next = { ...filters, search: value };
    setFilters(next);
    if (searchRef.current) clearTimeout(searchRef.current);
    searchRef.current = setTimeout(() => void fetchItems(1, next), 300);
  };

  const handleFilter = (key: keyof Filters, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    void fetchItems(1, next);
  };

  const getDetail = async (id: number): Promise<ContributionRate | null> => {
    try {
      const res = await api.getV1LegalParamsContributionsId(id);
      const raw = (res as unknown as { data: unknown }).data;
      return raw as ContributionRate;
    } catch { return null; }
  };

  const createItem = async (payload: Parameters<typeof api.postV1LegalParamsContributions>[0]) => {
    const toastId = toast.loading('Création en cours…');
    try {
      await api.postV1LegalParamsContributions(payload);
      toast.success('Règle légale créée avec succès.', { id: toastId });
      await fetchItems(pagination.page, filters);
      return true;
    } catch (err) {
      if (handle401(err)) { toast.dismiss(toastId); return false; }
      toast.error('Erreur lors de la création.', { id: toastId });
      return false;
    }
  };

  const updateItem = async (id: number, payload: Parameters<typeof api.putV1LegalParamsContributionsId>[1]) => {
    const toastId = toast.loading('Mise à jour…');
    try {
      await api.putV1LegalParamsContributionsId(id, payload);
      toast.success('Règle légale mise à jour.', { id: toastId });
      await fetchItems(pagination.page, filters);
      return true;
    } catch (err) {
      if (handle401(err)) { toast.dismiss(toastId); return false; }
      toast.error('Erreur lors de la mise à jour.', { id: toastId });
      return false;
    }
  };

  const deleteItem = async (id: number) => {
    const toastId = toast.loading('Suppression…');
    try {
      await api.deleteV1LegalParamsContributionsId(id);
      toast.success('Règle supprimée.', { id: toastId });
      await fetchItems(pagination.page, filters);
    } catch (err) {
      if (handle401(err)) { toast.dismiss(toastId); return; }
      toast.error('Impossible de supprimer cette règle.', { id: toastId });
    }
  };

  return {
    items, isLoading, error, pagination, filters,
    goToPage, handleSearch, handleFilter,
    getDetail, createItem, updateItem, deleteItem,
    refetch: () => void fetchItems(pagination.page, filters),
  };
}
