'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhConfigurationEntreprise } from '@/domains/shared/api/generated/sirh/admin-sirh-configuration-entreprise/admin-sirh-configuration-entreprise';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import type { CompanyProfile } from '../types/entreprise.types';

const api = getAdminSirhConfigurationEntreprise(axiosInstance);

export function useEntreprises() {
  const router = useRouter();
  const { logout } = useAuthStore();

  const [companies, setCompanies] = useState<CompanyProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchCompanies = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.getV1Company();
      const raw = (response as unknown as { data: unknown }).data;
      const list: CompanyProfile[] = Array.isArray(raw)
        ? (raw as CompanyProfile[])
        : raw != null
          ? [raw as CompanyProfile]
          : [];
      setCompanies(list);
    } catch (err) {
      /* 401 après épuisement du refresh → session invalide */
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        logout();
        router.push('/login');
        return;
      }
      setError('Impossible de charger les profils entreprise.');
    } finally {
      setIsLoading(false);
    }
  }, [logout, router]);

  useEffect(() => {
    void fetchCompanies();
  }, [fetchCompanies]);

  const toggleExpanded = (id: string | number) => {
    setExpandedId((prev) =>
      String(prev) === String(id) ? null : String(id)
    );
  };

  const archiveCompany = async (id: string | number) => {
    const toastId = toast.loading('Archivage en cours…');
    try {
      await api.patchV1CompanyIdArchive(Number(id));
      toast.success('Profil archivé avec succès.', { id: toastId });
      await fetchCompanies();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        toast.dismiss(toastId);
        logout();
        router.push('/login');
        return;
      }
      toast.error("Impossible d'archiver ce profil.", { id: toastId });
    }
  };

  return {
    companies,
    isLoading,
    error,
    expandedId,
    toggleExpanded,
    archiveCompany,
    refetch: fetchCompanies,
  };
}
