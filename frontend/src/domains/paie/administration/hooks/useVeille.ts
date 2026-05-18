'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhVeilleLégaleEtRéglementaire } from '@/domains/shared/api/generated/sirh/admin-sirh-veille-légale-et-réglementaire/admin-sirh-veille-légale-et-réglementaire';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import {
  MOCK_LEGAL_DOCS,
  normalizeDocStatus,
  type LegalDoc,
  type VeilleFormData,
} from '../types/veille.types';

const api = getAdminSirhVeilleLégaleEtRéglementaire(axiosInstance);
const PAGE_SIZE = 10;

interface Filters { search: string; type: string; status: string; }

function extractList(raw: unknown): LegalDoc[] {
  if (Array.isArray(raw)) return raw as LegalDoc[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data))  return obj.data  as LegalDoc[];
    if (Array.isArray(obj.items)) return obj.items as LegalDoc[];
  }
  return [];
}

/* Normalise les champs snake_case du backend vers camelCase pour l'affichage */
function normalizeDoc(d: LegalDoc): LegalDoc {
  return {
    ...d,
    status: normalizeDocStatus(d.status),
    referenceCode: d.referenceCode ?? (d as unknown as Record<string, string>).reference_code,
    type:          d.type          ?? (d as unknown as Record<string, string>).type_document,
    dateEntreeVigueur: d.dateEntreeVigueur ?? (d as unknown as Record<string, string>).date_vigueur,
    createdAt:     d.createdAt     ?? (d as unknown as Record<string, string>).uploaded_at,
  };
}

export function useVeille() {
  const router = useRouter();
  const { logout } = useAuthStore();

  const [docs,       setDocs]       = useState<LegalDoc[]>([]);
  const [allDocs,    setAllDocs]    = useState<LegalDoc[]>([]);
  const [isLoading,  setIsLoading]  = useState(true);
  const [error,      setError]      = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState(false);
  const [page,       setPage]       = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters,    setFilters]    = useState<Filters>({ search: '', type: '', status: '' });
  const [importOpen, setImportOpen] = useState(false);
  const [editDoc,    setEditDoc]    = useState<LegalDoc | null>(null);

  const searchRef = useRef<NodeJS.Timeout | null>(null);

  const handle401 = (err: unknown): boolean => {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      logout(); router.push('/login'); return true;
    }
    return false;
  };

  const applyFilters = useCallback((list: LegalDoc[], p: number, f: Filters) => {
    let filtered = list;
    if (f.search) {
      const q = f.search.toLowerCase();
      filtered = filtered.filter((d) =>
        (d.titre ?? '').toLowerCase().includes(q) ||
        (d.referenceCode ?? '').toLowerCase().includes(q)
      );
    }
    if (f.type)   filtered = filtered.filter((d) => (d.type ?? '').toLowerCase().includes(f.type.toLowerCase()));
    if (f.status) filtered = filtered.filter((d) => (d.status ?? '') === f.status);
    setTotalPages(Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
    setDocs(filtered.slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE));
  }, []);

  const fetchDocs = useCallback(async (p: number, f: Filters) => {
    setIsLoading(true); setError(null);
    try {
      const res  = await api.getV1RegulatoryWatch();
      const list = extractList((res as unknown as { data: unknown }).data).map(normalizeDoc);
      setAllDocs(list);
      setIsFallback(false);
      applyFilters(list, p, f);
    } catch (err) {
      if (handle401(err)) return;
      /* Fallback données démo si endpoint non disponible */
      const list = MOCK_LEGAL_DOCS.map(normalizeDoc);
      setAllDocs(list);
      setIsFallback(true);
      applyFilters(list, p, f);
    } finally { setIsLoading(false); }
  }, [applyFilters, logout, router]); // eslint-disable-line

  useEffect(() => { void fetchDocs(1, filters); }, [fetchDocs]); // eslint-disable-line

  /* Reapply filters when they change without re-fetching */
  useEffect(() => { applyFilters(allDocs, page, filters); }, [filters, page]); // eslint-disable-line

  const goToPage = (p: number) => setPage(p);

  const handleSearch = (value: string) => {
    const next = { ...filters, search: value };
    setFilters(next);
    if (searchRef.current) clearTimeout(searchRef.current);
    searchRef.current = setTimeout(() => applyFilters(allDocs, 1, next), 300);
  };

  const handleFilter = (key: keyof Filters, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
  };

  /* ── POST /v1/regulatory-watch ─────────────────────────────── */
  const importDoc = async (form: VeilleFormData): Promise<boolean> => {
    if (!form.file) { toast.error('Veuillez sélectionner un fichier.'); return false; }
    if (!form.titre.trim())             { toast.error('Le titre est requis.');             return false; }
    if (!form.referenceCode.trim())     { toast.error('Le code de référence est requis.'); return false; }
    if (!form.typeDocument.trim())      { toast.error('Le type de document est requis.');  return false; }
    if (!form.organismeEmetteur.trim()) { toast.error("L'organisme émetteur est requis."); return false; }
    if (!form.datePublication.trim())   { toast.error('La date de publication est requise.'); return false; }
    if (!form.dateVigueur.trim())       { toast.error("La date de vigueur est requise.");  return false; }

    const toastId = toast.loading('Importation en cours…');
    try {
      await api.postV1RegulatoryWatch(
        {
          file:              form.file,
          titre:             form.titre.trim(),
          referenceCode:     form.referenceCode.trim(),
          typeDocument:      form.typeDocument.trim(),
          organismeEmetteur: form.organismeEmetteur.trim(),
          datePublication:   form.datePublication,
          dateVigueur:       form.dateVigueur,
          dateExpiration:    form.dateExpiration || undefined,
          idRemplace:        form.idRemplace ? parseInt(form.idRemplace, 10) : undefined,
          noteObservation:   form.noteObservation.trim() || undefined,
        },
        {
          /* Supprimer le Content-Type par défaut (application/json) pour que
             axios auto-détecte multipart/form-data + boundary depuis le FormData */
          headers: { 'Content-Type': undefined },
        }
      );
      toast.success('Document importé avec succès.', { id: toastId });
      await fetchDocs(1, filters);
      return true;
    } catch (err) {
      if (handle401(err)) { toast.dismiss(toastId); return false; }
      const body = axios.isAxiosError(err) ? (err.response?.data as { message?: string } | undefined) : undefined;
      toast.error(body?.message ?? "Erreur lors de l'importation.", { id: toastId });
      return false;
    }
  };

  /* ── GET /v1/regulatory-watch/{id}/file ────────────────────── */
  const downloadDoc = async (id: number, titre: string) => {
    const toastId = toast.loading('Téléchargement…');
    try {
      const res  = await api.getV1RegulatoryWatchIdFile(id, { responseType: 'blob' });
      const blob = new Blob([(res as unknown as { data: BlobPart }).data]);
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url; a.download = `${titre}.pdf`; a.click();
      URL.revokeObjectURL(url);
      toast.success('Document téléchargé.', { id: toastId });
    } catch (err) {
      if (handle401(err)) { toast.dismiss(toastId); return; }
      toast.error('Erreur lors du téléchargement.', { id: toastId });
    }
  };

  /* ── PATCH /v1/regulatory-watch/{id}/archive ────────────────── */
  const archiveDoc = async (id: number) => {
    const toastId = toast.loading('Archivage en cours…');
    try {
      await api.patchV1RegulatoryWatchIdArchive(id);
      toast.success('Document archivé.', { id: toastId });
      await fetchDocs(page, filters);
    } catch (err) {
      if (handle401(err)) { toast.dismiss(toastId); return; }
      toast.error("Erreur lors de l'archivage.", { id: toastId });
    }
  };

  /* ── POST /v1/regulatory-watch/{id}/request-integration ─────── */
  const requestIntegration = async (id: number) => {
    const toastId = toast.loading('Demande d\'intégration en cours…');
    try {
      await api.postV1RegulatoryWatchIdRequestIntegration(id);
      toast.success('Demande d\'intégration envoyée.', { id: toastId });
      await fetchDocs(page, filters);
    } catch (err) {
      if (handle401(err)) { toast.dismiss(toastId); return; }
      toast.error("Erreur lors de la demande d'intégration.", { id: toastId });
    }
  };

  /* ── Navigation détail ──────────────────────────────────────── */
  const viewDetail = (id: number) => {
    router.push(`/admin/paie/administration/veille/detail?id=${id}`);
  };

  return {
    docs, isLoading, error, isFallback, page, totalPages, filters,
    importOpen, editDoc,
    goToPage, handleSearch, handleFilter,
    importDoc, downloadDoc, archiveDoc, requestIntegration, viewDetail,
    openImport:  () => setImportOpen(true),
    closeImport: () => setImportOpen(false),
    openEdit:    (doc: LegalDoc) => setEditDoc(doc),
    closeEdit:   () => setEditDoc(null),
    refetch:     () => void fetchDocs(page, filters),
  };
}
