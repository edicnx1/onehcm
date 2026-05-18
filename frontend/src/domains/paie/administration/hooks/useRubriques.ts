'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhRubriquesDePaie } from '@/domains/shared/api/generated/sirh/admin-sirh-rubriques-de-paie/admin-sirh-rubriques-de-paie';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import type { PayrollItem } from '../types/rubriques.types';

const api = getAdminSirhRubriquesDePaie(axiosInstance);
const PAGE_SIZE = 10;

interface Pagination {
  page: number;
  total: number;
  totalPages: number;
}

interface Filters {
  search: string;
  classification: string;
  isActive: string; // '' | 'true' | 'false'
}

/* ── Parse API response (envelope ou tableau direct) ─────────────── */
function parseResponse(raw: unknown): { items: PayrollItem[]; total: number } {
  if (Array.isArray(raw)) return { items: raw as PayrollItem[], total: raw.length };
  const env = raw as Record<string, unknown>;
  const items = Array.isArray(env?.data) ? (env.data as PayrollItem[]) : [];
  const total =
    typeof (env?.pagination as Record<string, unknown>)?.total === 'number'
      ? ((env.pagination as Record<string, number>).total)
      : items.length;
  return { items, total };
}

export function useRubriques() {
  const router = useRouter();
  const { logout } = useAuthStore();

  const [items, setItems] = useState<PayrollItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState<Filters>({ search: '', classification: '', isActive: '' });

  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);

  /* ── Fetch ──────────────────────────────────────────────────────── */
  const fetchItems = useCallback(async (page: number, f: Filters) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, unknown> = { page, limit: PAGE_SIZE };
      if (f.search) params.search = f.search;
      if (f.classification) params.classification = f.classification;
      if (f.isActive !== '') params.isActive = f.isActive === 'true';

      const res = await api.getV1PayrollItems(params as Parameters<typeof api.getV1PayrollItems>[0]);
      const { items: data, total } = parseResponse((res as unknown as { data: unknown }).data);
      setItems(data);
      setPagination({
        page,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        logout(); router.push('/login'); return;
      }
      setError('Impossible de charger les rubriques de paie.');
    } finally {
      setIsLoading(false);
    }
  }, [logout, router]);

  useEffect(() => {
    void fetchItems(1, filters);
  }, [fetchItems]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Changement de page ─────────────────────────────────────────── */
  const goToPage = (page: number) => {
    void fetchItems(page, filters);
  };

  /* ── Recherche avec debounce 300ms ──────────────────────────────── */
  const handleSearch = (value: string) => {
    const next = { ...filters, search: value };
    setFilters(next);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => void fetchItems(1, next), 300);
  };

  /* ── Changement de filtre ────────────────────────────────────────── */
  const handleFilter = (key: keyof Filters, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    void fetchItems(1, next);
  };

  /* ── Toggle statut ───────────────────────────────────────────────── */
  const toggleStatus = async (item: PayrollItem) => {
    const newStatus = !item.isActive;
    // Optimistic update
    setItems((prev) => prev.map((r) => r.code === item.code ? { ...r, isActive: newStatus } : r));
    try {
      await api.patchV1PayrollItemsCodeStatus(item.code, newStatus);
    } catch (err) {
      // Rollback
      setItems((prev) => prev.map((r) => r.code === item.code ? { ...r, isActive: item.isActive } : r));
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        logout(); router.push('/login'); return;
      }
      toast.error('Impossible de modifier le statut.');
    }
  };

  /* ── Suppression ─────────────────────────────────────────────────── */
  const deleteItem = async (code: string) => {
    const toastId = toast.loading('Suppression en cours…');
    try {
      await api.deleteV1PayrollItemsCode(code);
      toast.success('Rubrique supprimée.', { id: toastId });
      await fetchItems(pagination.page, filters);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        toast.dismiss(toastId); logout(); router.push('/login'); return;
      }
      toast.error('Impossible de supprimer cette rubrique.', { id: toastId });
    }
  };

  /* ── Export XML ─────────────────────────────────────────────────── */
  const exportXML = async () => {
    const toastId = toast.loading('Export en cours…');
    try {
      const res = await api.getV1PayrollItemsExport({ responseType: 'blob' });
      const blob = new Blob([(res as unknown as { data: BlobPart }).data], { type: 'application/xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rubriques-paie-${new Date().toISOString().slice(0, 10)}.xml`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export réussi.', { id: toastId });
    } catch {
      toast.error("Erreur lors de l'export.", { id: toastId });
    }
  };

  return {
    items,
    isLoading,
    error,
    pagination,
    filters,
    goToPage,
    handleSearch,
    handleFilter,
    toggleStatus,
    deleteItem,
    exportXML,
    refetch: () => void fetchItems(pagination.page, filters),
  };
}
