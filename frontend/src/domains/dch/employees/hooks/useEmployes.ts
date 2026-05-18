'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhGestionDesEmployés } from '@/domains/shared/api/generated/sirh/admin-sirh-gestion-des-employés/admin-sirh-gestion-des-employés';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { getAgenceLabel, type Employee } from '../types/employes.types';
import { getAdminSirhRéférentiels } from '@/domains/shared/api/generated/sirh/admin-sirh-référentiels/admin-sirh-référentiels';

const refApi = getAdminSirhRéférentiels(axiosInstance);

const api = getAdminSirhGestionDesEmployés(axiosInstance);
const PAGE_SIZE = 10;

interface Pagination { page: number; total: number; totalPages: number; }
interface Filters { search: string; agence: string; status: string; }

/* ── Normalise le statut API (anglais) → label FR ────────────── */
const STATUS_MAP: Record<string, string> = {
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
  return STATUS_MAP[s.toLowerCase()] ?? s;
}

function extractArray(raw: unknown): Employee[] {
  /* Tableau direct */
  if (Array.isArray(raw)) return raw as Employee[];

  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;

    /* { data: [...] } */
    if (Array.isArray(obj.data)) return obj.data as Employee[];

    /* { data: { items: [...] } } */
    if (obj.data && typeof obj.data === 'object') {
      const nested = obj.data as Record<string, unknown>;
      if (Array.isArray(nested.items)) return nested.items as Employee[];
    }

    /* { items: [...] } */
    if (Array.isArray(obj.items)) return obj.items as Employee[];
  }

  return [];
}

function parseList(raw: unknown): { items: Employee[]; total: number } {
  const list = extractArray(raw);

  /* Normalise le champ status pour chaque employé */
  const items = list.map((e) => ({ ...e, status: normalizeStatus(e.status) }));
  return { items, total: items.length };
}

export function useEmployes() {
  const router = useRouter();
  const { logout } = useAuthStore();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState<Filters>({ search: '', agence: '', status: '' });
  const [openDropdownIdx, setOpenDropdownIdx] = useState<number | null>(null);
  const [agenceMap, setAgenceMap] = useState<Map<number, string>>(new Map());
  const searchRef = useRef<NodeJS.Timeout | null>(null);

  /* Charge le référentiel agences une seule fois */
  useEffect(() => {
    void refApi.getV1ReferentielsAgences().then((r) => {
      const raw = (r as unknown as { data: unknown }).data;
      const list = Array.isArray(raw) ? raw : ((raw as Record<string, unknown>)?.data ?? []) as unknown[];
      const map = new Map<number, string>();
      (list as { id?: number; code?: string; label?: string }[]).forEach((item) => {
        if (item.id) {
          /* Supprime le préfixe "[CODE] " si présent */
          const lbl = (item.label ?? item.code ?? String(item.id)).replace(/^\[[^\]]*\]\s*/, '').trim();
          map.set(item.id, lbl || String(item.id));
        }
      });
      setAgenceMap(map);
    }).catch(() => { /* silencieux si le référentiel est indisponible */ });
  }, []); // eslint-disable-line

  const handle401 = useCallback((err: unknown): boolean => {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      logout(); router.push('/login'); return true;
    }
    return false;
  }, [logout, router]);

  const fetchEmployees = useCallback(async (page: number, f: Filters) => {
    setIsLoading(true); setError(null);
    try {
      /* Seul le paramètre de recherche est envoyé — la pagination se fait côté client */
      const params = f.search ? { q: f.search } : undefined;
      const res = await api.getV1Employees(params);

      /* Accepte : tableau direct, { data: [] }, { data: { items: [] } }, { items: [] } */
      const rawBody = (res as unknown as { data: unknown }).data;
      let { items } = parseList(rawBody);

      /* Filtrage local agence/statut */
      if (f.agence) {
        const q = f.agence.toLowerCase();
        items = items.filter((e) => getAgenceLabel(e, agenceMap).toLowerCase().includes(q));
      }
      if (f.status) {
        items = items.filter((e) => e.status === f.status);
      }

      const total = items.length;
      const start = (page - 1) * PAGE_SIZE;
      setEmployees(items.slice(start, start + PAGE_SIZE));
      setPagination({ page, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
    } catch (err) {
      if (!handle401(err)) setError('Impossible de charger les employés.');
    } finally { setIsLoading(false); }
  }, [handle401, agenceMap]);

  useEffect(() => { void fetchEmployees(1, filters); }, [fetchEmployees]); // eslint-disable-line

  /* ── Navigation ─────────────────────────────────────────────── */
  const goToPage = (page: number) => void fetchEmployees(page, filters);

  const handleSearch = (value: string) => {
    const next = { ...filters, search: value };
    setFilters(next);
    if (searchRef.current) clearTimeout(searchRef.current);
    searchRef.current = setTimeout(() => void fetchEmployees(1, next), 300);
  };

  const handleFilter = (key: keyof Filters, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    void fetchEmployees(1, next);
  };

  /* ── Actions ─────────────────────────────────────────────────── */
  const downloadPdf = async (id: number) => {
    const toastId = toast.loading('Téléchargement…');
    try {
      const res = await api.getV1EmployeesIdFicheSignaletiquePdf(id, { responseType: 'blob' });
      const blob = new Blob([(res as unknown as { data: BlobPart }).data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `fiche-${id}.pdf`; a.click();
      URL.revokeObjectURL(url);
      toast.success('Fiche téléchargée.', { id: toastId });
    } catch (err) {
      if (handle401(err)) { toast.dismiss(toastId); return; }
      toast.error('Erreur lors du téléchargement.', { id: toastId });
    }
  };

  const changeStatus = async (id: number, status: string) => {
    const toastId = toast.loading('Mise à jour du statut…');
    try {
      await axiosInstance.patch(`/v1/employees/${id}/status`, { status });
      toast.success('Statut mis à jour.', { id: toastId });
      await fetchEmployees(pagination.page, filters);
    } catch (err) {
      if (handle401(err)) { toast.dismiss(toastId); return; }
      toast.error('Erreur lors du changement de statut.', { id: toastId });
    }
  };

  /* ── Dropdown UI ─────────────────────────────────────────────── */
  const toggleDropdown = (idx: number) =>
    setOpenDropdownIdx((prev) => (prev === idx ? null : idx));
  const closeDropdown = () => setOpenDropdownIdx(null);

  return {
    employees, isLoading, error, pagination, filters, agenceMap,
    goToPage, handleSearch, handleFilter,
    downloadPdf, changeStatus,
    openDropdownIdx, toggleDropdown, closeDropdown,
    refetch: () => void fetchEmployees(pagination.page, filters),
  };
}
