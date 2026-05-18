'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhGestionDesEmployés } from '@/domains/shared/api/generated/sirh/admin-sirh-gestion-des-employés/admin-sirh-gestion-des-employés';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import type { Employee } from '../types/employes.types';

import toast from 'react-hot-toast';

const api = getAdminSirhGestionDesEmployés(axiosInstance);

/* ── Parse réponse API (accepte enveloppe ou objet direct) ─────── */
function extractEmployee(raw: unknown): Employee | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  /* { data: { id, nom, ... } } */
  if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
    return obj.data as unknown as Employee;
  }

  /* Objet direct { id, nom, ... } */
  if ('id' in obj || 'matricule' in obj) return obj as unknown as Employee;

  return null;
}

/* ── Normalize status API → label FR ──────────────────────────── */
const STATUS_MAP: Record<string, string> = {
  active: 'Actif', inactive: 'Inactif', suspended: 'Suspendu',
  on_leave: 'En congé', trial: "Période d'essai",
  terminated: 'Licencié', retired: 'Retraité', incomplete: 'À compléter',
};

function normalizeStatus(s?: string | null): string {
  if (!s) return 'Inactif';
  return STATUS_MAP[s.toLowerCase()] ?? s;
}

/* ── Hook ──────────────────────────────────────────────────────── */
export function useEmployeFiche(id: number | null) {
  const router = useRouter();
  const { logout } = useAuthStore();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployee = useCallback(async () => {
    if (!id || id <= 0) {
      setError('Identifiant employé invalide.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await api.getV1EmployeesId(id);
      const raw = (res as unknown as { data: unknown }).data;
      const emp = extractEmployee(raw);

      if (!emp) {
        setError('Employé introuvable.');
        return;
      }

      setEmployee({ ...emp, status: normalizeStatus(emp.status) });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) { logout(); router.push('/login'); return; }
        if (err.response?.status === 404) { setError('Cet employé n\'existe pas.'); return; }
      }
      setError('Impossible de charger la fiche employé.');
    } finally {
      setIsLoading(false);
    }
  }, [id, logout, router]);

  useEffect(() => {
    void fetchEmployee();
  }, [fetchEmployee]);

  const downloadPdf = async () => {
    if (!id) return;
    const toastId = toast.loading('Téléchargement de la fiche…');
    try {
      const res = await api.getV1EmployeesIdFicheSignaletiquePdf(id, { responseType: 'blob' });
      const blob = new Blob([(res as unknown as { data: BlobPart }).data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fiche-signaletique-${employee?.matricule ?? id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Fiche téléchargée.', { id: toastId });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        toast.dismiss(toastId); logout(); router.push('/login'); return;
      }
      toast.error('Erreur lors du téléchargement.', { id: toastId });
    }
  };

  const changeStatus = async (status: string) => {
    if (!id) return;
    const toastId = toast.loading('Mise à jour du statut…');
    try {
      await axiosInstance.patch(`/v1/employees/${id}/status`, { status });
      toast.success('Statut mis à jour.', { id: toastId });
      await fetchEmployee();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        toast.dismiss(toastId); logout(); router.push('/login'); return;
      }
      toast.error('Erreur lors du changement de statut.', { id: toastId });
    }
  };

  return { employee, isLoading, error, refetch: fetchEmployee, downloadPdf, changeStatus };
}
