'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';

/* ── Types ──────────────────────────────────────────────────────── */
export interface PendingEmployee {
  id: number;
  nom: string;
  prenom: string;
  email: string | null;
  status: string;
  contractType?: string;
  hireDate?: string;
  tempMatricule?: string;
}

export interface IntegrationPayload {
  matricule: string;
  role: string;
  status: string;
  email: string;
}

/* ── Hook ────────────────────────────────────────────────────────── */
export function usePendingEmployes(enabled = true) {
  const router = useRouter();
  const { logout } = useAuthStore();

  const [pendingList, setPendingList]     = useState<PendingEmployee[]>([]);
  const [isLoading, setIsLoading]         = useState(true);
  const [error, setError]                 = useState<string | null>(null);
  const [isGenerating, setIsGenerating]   = useState(false);
  const [isIntegrating, setIsIntegrating] = useState(false);

  const handle401 = (err: unknown): boolean => {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      logout(); router.push('/login'); return true;
    }
    return false;
  };

  /* ── Récupère la liste des employés en attente ──────────────── */
  const fetchPending = useCallback(async () => {
    setIsLoading(true); setError(null);
    try {
      const res = await axiosInstance.get('/v1/sirh/employees/pending');
      const raw = res.data;
      const list = Array.isArray(raw) ? raw
        : Array.isArray(raw?.data) ? raw.data
        : [];
      setPendingList(list as PendingEmployee[]);
    } catch (err) {
      if (!handle401(err)) setError('Impossible de charger les employés en attente.');
    } finally { setIsLoading(false); }
  }, [logout, router]); // eslint-disable-line

  useEffect(() => { if (enabled) void fetchPending(); }, [fetchPending, enabled]);

  /* ── Génère un matricule unique ──────────────────────────────── */
  const generateMatricule = async (): Promise<string | null> => {
    setIsGenerating(true);
    try {
      const res = await axiosInstance.get('/v1/sirh/matricule/generate');
      const raw = res.data;
      return typeof raw === 'string' ? raw
        : (raw?.matricule ?? raw?.data?.matricule ?? raw?.data ?? null);
    } catch (err) {
      if (!handle401(err)) toast.error('Erreur lors de la génération du matricule.');
      return null;
    } finally { setIsGenerating(false); }
  };

  /* ── Intègre un employé (assigne matricule, rôle, statut, email) */
  const integrateEmployee = async (
    id: number,
    payload: IntegrationPayload,
  ): Promise<boolean> => {
    setIsIntegrating(true);
    const toastId = toast.loading('Intégration en cours…');

    /* Construit le corps : email omis s'il est vide (évite la validation format email) */
    const body: Record<string, string> = {
      matricule: payload.matricule.trim(),
      role:      payload.role.trim(),
      status:    payload.status || 'inactive',
    };
    if (payload.email?.trim()) body.email = payload.email.trim();

    console.info('[integrateEmployee] payload →', JSON.stringify(body));

    try {
      await axiosInstance.post(`/v1/sirh/employees/${id}/integrate`, body);
      toast.success('Employé intégré avec succès.', { id: toastId });
      await fetchPending();
      return true;
    } catch (err) {
      if (handle401(err)) { toast.dismiss(toastId); return false; }

      /* Log complet pour debug */
      if (axios.isAxiosError(err)) {
        console.error('[integrateEmployee] 422 response →', JSON.stringify(err.response?.data, null, 2));
      }

      const data = axios.isAxiosError(err) ? (err.response?.data as Record<string, unknown>) : null;
      const detail =
        data?.message ??
        data?.error ??
        data?.title ??
        (Array.isArray(data?.errors)
          ? (data.errors as string[]).join(', ')
          : data?.errors && typeof data.errors === 'object'
            ? Object.entries(data.errors as Record<string, string[]>)
                .map(([k, v]) => `${k}: ${v.join(', ')}`)
                .join(' | ')
            : `Erreur ${axios.isAxiosError(err) ? err.response?.status : ''}`) ??
        'Erreur inattendue.';

      toast.error(String(detail), { id: toastId });
      return false;
    } finally { setIsIntegrating(false); }
  };

  return {
    pendingList, isLoading, error,
    isGenerating, isIntegrating,
    generateMatricule, integrateEmployee,
    refetch: fetchPending,
  };
}
