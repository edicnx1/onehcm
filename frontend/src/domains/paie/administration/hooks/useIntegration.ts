'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getDsiIntégrationDeFichiers } from '@/domains/shared/api/generated/dsi/dsi-intégration-de-fichiers/dsi-intégration-de-fichiers';
import { DsiFileType } from '@/domains/shared/api/generated/dsi/model/dsiFileType';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import {
  detectFileType,
  normalizeFileStatus,
  type ExternalFile,
  type IntegrationTab,
} from '../types/integration.types';

const api = getDsiIntégrationDeFichiers(axiosInstance);
const PAGE_SIZE = 8;

interface PeriodFilter { month: number; year: number; }

function extractList(raw: unknown): ExternalFile[] {
  if (Array.isArray(raw)) return raw as ExternalFile[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as ExternalFile[];
    return [];
  }
  return [];
}

export function useIntegration() {
  const router = useRouter();
  const { logout } = useAuthStore();

  /* ── État ─────────────────────────────────────────────────── */
  const [activeTab, setActiveTab] = useState<IntegrationTab>('Fichiers SINGA');
  const [allFiles, setAllFiles] = useState<ExternalFile[]>([]);
  const [files, setFiles] = useState<ExternalFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [period, setPeriod] = useState<PeriodFilter>(() => {
    const now = new Date();
    return { month: now.getMonth() + 1, year: now.getFullYear() };
  });

  const handle401 = useCallback((err: unknown): boolean => {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      logout(); router.push('/login'); return true;
    }
    return false;
  }, [logout, router]);

  /* ── Fetch liste complète ────────────────────────────────── */
  const fetchFiles = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const params = statusFilter && statusFilter !== 'Tous' ? { status: statusFilter } : undefined;
      const res = await api.getV1DsiExternalFiles(params);
      const raw = (res as unknown as { data: unknown }).data;
      const list = extractList(raw).map((f) => ({ ...f, status: normalizeFileStatus(f.status) }));
      setAllFiles(list);
    } catch (err) {
      if (!handle401(err)) setError('Impossible de charger les fichiers d\'intégration.');
    } finally { setLoading(false); }
  }, [statusFilter, handle401]);

  useEffect(() => { void fetchFiles(); }, [fetchFiles]);

  /* ── Filtrage client-side (tab + période + statut) ───────── */
  useEffect(() => {
    const isSingaTab = activeTab === 'Fichiers SINGA';
    
    let filtered = allFiles.filter((f) => {
      const type = detectFileType(f);
      if (isSingaTab) return type === 'SINGA';
      return type === 'ASSUR_AUTO';
    });

    if (statusFilter && statusFilter !== 'Tous') {
      filtered = filtered.filter((f) => (f.status ?? '').toLowerCase() === normalizeFileStatus(statusFilter).toLowerCase());
    }

    /* Filtre par période */
    filtered = filtered.filter((f) => {
      const d = f.receivedAt ?? f.createdAt;
      if (!d) return true;
      const date = new Date(d);
      return date.getMonth() + 1 === period.month && date.getFullYear() === period.year;
    });

    setTotalPages(Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
    const start = (page - 1) * PAGE_SIZE;
    setFiles(filtered.slice(start, start + PAGE_SIZE));
  }, [allFiles, activeTab, statusFilter, period, page]);

  const goToPage = (p: number) => setPage(p);

  const prevMonth = () => setPeriod((prev) => {
    if (prev.month === 1) return { month: 12, year: prev.year - 1 };
    return { month: prev.month - 1, year: prev.year };
  });

  const nextMonth = () => setPeriod((prev) => {
    if (prev.month === 12) return { month: 1, year: prev.year + 1 };
    return { month: prev.month + 1, year: prev.year };
  });

  const prevYear = () => setPeriod((prev) => ({ ...prev, year: prev.year - 1 }));
  const nextYear = () => setPeriod((prev) => ({ ...prev, year: prev.year + 1 }));

  /* ── Actions ─────────────────────────────────────────────── */
  const uploadFile = useCallback(async (file: File, type: string) => {
    try {
      setLoading(true);
      await api.postV1DsiExternalFiles(
        { type: type as DsiFileType },
        { file },
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      toast.success('Fichier importé avec succès.');
      await fetchFiles();
      return true;
    } catch (error) {
      if (!handle401(error)) toast.error("Erreur lors de l'importation.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchFiles, handle401]);

  const transferFile = useCallback(async (id: number) => {
    const toastId = toast.loading('Transfert en cours…');
    try {
      await api.patchV1DsiExternalFilesIdTransfer(id);
      toast.success('Fichier transféré avec succès.', { id: toastId });
      await fetchFiles();
    } catch (err) {
      if (!handle401(err)) toast.error("Erreur lors du transfert.", { id: toastId });
    }
  }, [fetchFiles, handle401]);

  const validateFile = useCallback(async (id: number) => {
    const toastId = toast.loading('Validation en cours…');
    try {
      setLoading(true);
      await axiosInstance.patch(`/v1/dsi/external-files/${id}/validate`);
      toast.success('Fichier validé avec succès.', { id: toastId });
      await fetchFiles();
      return true;
    } catch (error) {
      if (!handle401(error)) toast.error("Erreur lors de la validation.", { id: toastId });
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchFiles, handle401]);

  const archiveFile = useCallback(async (id: number) => {
    const toastId = toast.loading('Archivage en cours…');
    try {
      await api.patchV1DsiExternalFilesIdArchive(id);
      toast.success('Fichier archivé.', { id: toastId });
      await fetchFiles();
    } catch (error) {
      if (!handle401(error)) toast.error("Erreur lors de l'archivage.", { id: toastId });
    }
  }, [fetchFiles, handle401]);

  const downloadFile = async (id: number, filename?: string) => {
    const toastId = toast.loading('Téléchargement…');
    try {
      const res = await api.getV1DsiExternalFilesIdDownload(id, { responseType: 'blob' });
      const blob = new Blob([(res as unknown as { data: BlobPart }).data]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename ?? `file-${id}.txt`; a.click();
      URL.revokeObjectURL(url);
      toast.success('Fichier téléchargé.', { id: toastId });
    } catch (err) {
      if (!handle401(err)) toast.error('Erreur lors du téléchargement.', { id: toastId });
    }
  };

  const MONTH_NAMES = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

  return {
    activeTab, setActiveTab,
    files, loading, error, page, totalPages, statusFilter, period,
    setStatusFilter, goToPage, prevMonth, nextMonth, prevYear, nextYear, refetch: fetchFiles,
    uploadFile, transferFile, validateFile, archiveFile, downloadFile,
    periodLabel: `${MONTH_NAMES[period.month - 1]} ${period.year}`,
  };
}
