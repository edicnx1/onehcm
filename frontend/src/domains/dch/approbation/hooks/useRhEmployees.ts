'use client';

import { useCallback, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import axios from 'axios';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getCorrespondantRhModuleRh } from '@/domains/shared/api/generated/core-rh/correspondant-rh-module-rh/correspondant-rh-module-rh';
import type { GetV1RhEmployeesParams } from '@/domains/shared/api/generated/core-rh/model';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import type { RhEmployee, RhEmployeesPage } from '../types/approbation.types';

const rhApi = getCorrespondantRhModuleRh(axiosInstance);
const PAGE_SIZE = 10;

const STATUS_FR: Record<string, string> = {
  active:     'Actif',
  inactive:   'Inactif',
  suspended:  'Suspendu',
  on_leave:   'En congé',
  trial:      "Période d'essai",
  terminated: 'Licencié',
  retired:    'Retraité',
  incomplete: 'À compléter',
};

function normalizeStatus(s?: string | null): string {
  if (!s) return 'Inactif';
  return STATUS_FR[s.toLowerCase()] ?? s;
}

function parsePage(raw: unknown, currentPage: number): RhEmployeesPage {
  const body = (raw ?? {}) as Record<string, unknown>;
  const rawItems = Array.isArray(body.items) ? (body.items as RhEmployee[]) : [];
  const items = rawItems.map((e) => ({ ...e, status: normalizeStatus(e.status) }));
  const total = typeof body.total === 'number' ? body.total : items.length;
  return {
    items,
    total,
    page: currentPage,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

interface Filters {
  search: string;
  status: string;
  contrat: string;
}

export function useRhEmployees() {
  const router = useRouter();
  const { logout } = useAuthStore();

  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({ search: '', status: '', contrat: '' });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const searchTimer = useRef<NodeJS.Timeout | null>(null);

  const handle401 = useCallback(
    (err: unknown): boolean => {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        logout();
        router.push('/login');
        return true;
      }
      return false;
    },
    [logout, router],
  );

  const { data, isLoading, isError, isFetching, error, refetch } = useQuery<RhEmployeesPage>({
    queryKey: ['correspondant-rh', 'employees', page, debouncedSearch, filters.status, filters.contrat],
    queryFn: async () => {
      try {
        const params: GetV1RhEmployeesParams = { page, page_size: PAGE_SIZE };
        if (debouncedSearch) params.search = debouncedSearch;
        if (filters.status)  params.status  = filters.status;
        if (filters.contrat) params.contrat = filters.contrat;

        const res = await rhApi.getV1RhEmployees(params);
        const raw = (res as unknown as { data: unknown }).data;
        return parsePage(raw, page);
      } catch (err) {
        handle401(err);
        throw err;
      }
    },
    staleTime: 60_000,
  });

  const handleSearch = (value: string) => {
    setFilters((prev) => ({ ...prev, search: value }));
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(value);
      setPage(1);
    }, 300);
  };

  const handleFilterStatus = (rawStatus: string) => {
    setFilters((prev) => ({ ...prev, status: rawStatus }));
    setPage(1);
  };

  const handleFilterContrat = (contrat: string) => {
    setFilters((prev) => ({ ...prev, contrat }));
    setPage(1);
  };

  return {
    employees: data?.items ?? [],
    isLoading,
    isError,
    isFetching,
    error,
    pagination: {
      page,
      total: data?.total ?? 0,
      totalPages: data?.totalPages ?? 1,
    },
    filters,
    goToPage: setPage,
    handleSearch,
    handleFilterStatus,
    handleFilterContrat,
    refetch,
  };
}
