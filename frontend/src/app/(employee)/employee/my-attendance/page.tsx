'use client';

import React from 'react';
import { MobileHeader } from '@/components/shared/MobileHeader';
import {
  ChevronDown,
  Loader2,
  File,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Eye as EyeIcon
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { getPortailAgentMesHeuresSupp } from '@/domains/shared/api/generated/employee/portail-agent-mes-heures-supp/portail-agent-mes-heures-supp';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';

/* ─── Helpers de statut normalisés ─────────────────────────────────── */

function getOvertimeStatusLabel(status?: string | null): string {
  if (!status) return 'Nouvelle';
  const s = status.trim().toLowerCase();
  if (s.includes('valid') || s === 'validated' || s === 'valide rh') return 'Validé RH';
  if (s.includes('refus') || s === 'rejected' || s === 'rejet') return 'Refusé';
  if (s.includes('attente') || s === 'pending') return 'En attente';
  if (s === 'new' || s === 'nouvelle') return 'Nouvelle';
  return status;
}

function getOvertimeStatusStyle(normalizedStatus: string): string {
  switch (normalizedStatus) {
    case 'Validé RH':
      return 'bg-[#28A7454D] text-[#28A745]'; // Vert
    case 'Refusé':
      return 'bg-[#FEE2E2] text-[#EF4444]'; // Rouge
    case 'En attente':
      return 'bg-[#FFEDD5] text-[#F97316]'; // Orange / Jaune
    case 'Nouvelle':
    default:
      return 'bg-[#DBEAFE] text-[#3B82F6]'; // Bleu
  }
}

function StatusBadge({ status }: { status: string }) {
  const norm = getOvertimeStatusLabel(status);
  const cls = getOvertimeStatusStyle(norm);
  return (
    <span className={`px-4 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap ${cls} flex items-center gap-2 w-fit`}>
      <span className={`w-1.5 h-1.5 rounded-full fill-current bg-current`} />
      {norm}
    </span>
  );
}

/* ─── Main Page ─────────────────────────────────────────────────── */

interface OvertimeItem {
  id: number;
  employeeId: number;
  workDate: string;
  rateCode: string;
  hours: number;
  status: string;
  motif: string;
  commentaireChef: string | null;
  commentaireEmploye: string | null;
  casConfirmation: number | null;
  heuresConfirmees: number | null;
  employeeName?: string;
  createdAt?: string;
  statusLabel?: string;
}

interface OvertimeResponseData {
  items?: OvertimeItem[];
  data?: OvertimeItem[];
}

export default function MyAttendancePage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [loading, setLoading] = React.useState(true);
  const [overtimeList, setOvertimeList] = React.useState<OvertimeItem[]>([]);

  const today = React.useMemo(() => new Date(), []);
  const months = React.useMemo(() => ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'], []);
  const currentMonthName = months[today.getMonth()];
  const currentYear = today.getFullYear();

  // Filters and Pagination State
  const [selectedMonth, setSelectedMonth] = React.useState(currentMonthName);
  const [selectedYear, setSelectedYear] = React.useState(currentYear);
  const [selectedStatus, setSelectedStatus] = React.useState('tous');
  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 8;

  const statuses = ['tous', 'Nouvelle', 'Validé RH', 'En attente', 'Refusé'];

  const { isAuthenticated } = useAuthStore();

  React.useEffect(() => {
    const fetchOvertime = async () => {
      if (!isAuthenticated) return;
      try {
        setLoading(true);
        const api = getPortailAgentMesHeuresSupp(axiosInstance);
        const response = await api.getV1MeOvertime();
        const data = response.data as unknown;
        const list: OvertimeItem[] = Array.isArray(data)
          ? data
          : ((data as OvertimeResponseData)?.items || (data as OvertimeResponseData)?.data || []);
        setOvertimeList(list);
      } catch (error) {
        console.error("Erreur lors du chargement des heures supplémentaires:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchOvertime();
  }, [isAuthenticated]);

  // Filtering Logic
  const filteredData = React.useMemo(() => {
    return overtimeList.filter(item => {
      const normItemStatus = getOvertimeStatusLabel(item.status).toLowerCase();
      const filterStatus = selectedStatus.toLowerCase();

      const statusMatch = selectedStatus === 'tous' || normItemStatus === filterStatus;

      // Date filtering
      const dateStr = item.workDate;
      if (!dateStr) return statusMatch;

      const date = new Date(dateStr);
      const monthMatch = months[date.getMonth()] === selectedMonth;
      const yearMatch = date.getFullYear() === selectedYear;

      return statusMatch && monthMatch && yearMatch;
    });
  }, [overtimeList, selectedStatus, selectedMonth, selectedYear, months]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleMonthChange = (dir: 'next' | 'prev') => {
    const idx = months.indexOf(selectedMonth);
    if (dir === 'next') {
      if (idx === 11) {
        setSelectedMonth(months[0]);
        setSelectedYear(prev => prev + 1);
      } else {
        setSelectedMonth(months[idx + 1]);
      }
    } else {
      if (idx === 0) {
        setSelectedMonth(months[11]);
        setSelectedYear(prev => prev - 1);
      } else {
        setSelectedMonth(months[idx - 1]);
      }
    }
    setCurrentPage(1);
  };

  const handleYearChange = (dir: 'next' | 'prev') => {
    setSelectedYear(prev => dir === 'next' ? prev + 1 : prev - 1);
    setCurrentPage(1);
  };

  // Stats for Mobile Summary Cards
  const stats = React.useMemo(() => {
    const counts = { new: 0, pending: 0, validated: 0 };
    overtimeList.forEach(item => {
      const s = (item.status || '').toLowerCase();
      if (s.includes('nouvelle') || s === 'new') counts.new++;
      else if (s.includes('attente') || s === 'pending') counts.pending++;
      else if (s.includes('validé') || s === 'validated' || s === 'valide') counts.validated++;
    });
    return counts;
  }, [overtimeList]);

  // Monthly progress
  const monthlyValidatedHours = React.useMemo(() => {
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    return overtimeList
      .filter(item => {
        const d = new Date(item.workDate || '');
        const s = (item.status || '').toLowerCase();
        const isValid = s.includes('validé') || s.includes('validated') || s.includes('valide');
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear && isValid;
      })
      .reduce((sum, item) => sum + (item.heuresConfirmees || item.hours || 0), 0);
  }, [overtimeList, today]);

  const latestNewDeclaration = React.useMemo(() => {
    return [...overtimeList]
      .filter(i => (i.status || '').toLowerCase().includes('nouvelle'))
      .sort((a, b) => new Date(b.workDate || '').getTime() - new Date(a.workDate || '').getTime())[0];
  }, [overtimeList]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <Loader2 className="w-10 h-10 text-[#173F7A] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans w-full">

      {/* ── MOBILE VIEW ─────────────────────────────────────────────────── */}
      <div className="md:hidden flex flex-col pb-8">
        {/* Header */}
        <MobileHeader title="Heures supplémentaires" subtitle={user?.name || ''} />

        <div className="p-6 flex flex-col gap-6">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex flex-col items-center gap-1 shadow-sm">
              <span className="text-[11px] font-bold text-blue-600 uppercase">Nouvelle</span>
              <span className="text-[18px] font-bold text-slate-900 leading-none">{stats.new}</span>
            </div>
            <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 flex flex-col items-center gap-1 shadow-sm">
              <span className="text-[11px] font-bold text-orange-600 uppercase">En attente</span>
              <span className="text-[18px] font-bold text-slate-900 leading-none">{stats.pending}</span>
            </div>
            <div className="bg-green-50 border border-green-100 rounded-xl p-3 flex flex-col items-center gap-1 shadow-sm">
              <span className="text-[11px] font-bold text-green-600 uppercase">Validées</span>
              <span className="text-[18px] font-bold text-slate-900 leading-none">{stats.validated}</span>
            </div>
          </div>

          {/* Highlight Banner */}
          {latestNewDeclaration && (
            <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-4 flex flex-col gap-4 shadow-sm">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center text-blue-600 shadow-sm border border-blue-100">
                    <File size={18} />
                  </div>
                  <div className="flex flex-col">
                    <p className="text-[12px] font-bold text-blue-800 leading-tight">Nouvelle déclaration</p>
                    <p className="text-[11px] font-medium text-blue-600/80 tracking-tight">
                      {latestNewDeclaration.workDate ? format(new Date(latestNewDeclaration.workDate), 'dd–dd MMM. yyyy', { locale: fr }) : 'Période récente'} · {latestNewDeclaration.hours || 0}h
                    </p>
                    <p className="text-[10px] font-medium text-blue-400 mt-0.5 italic">Déclaré par {latestNewDeclaration.employeeName || 'Chef de secteur'}</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-blue-400">Récemment</span>
              </div>
              <button
                onClick={() => router.push(`/employee/my-attendance/${latestNewDeclaration.id}`)}
                className="w-full bg-white border border-blue-200 py-2.5 rounded-lg text-[12px] font-bold text-blue-600 flex items-center justify-center gap-2 shadow-sm hover:bg-blue-50 transition-colors"
              >
                <EyeIcon size={14} />
                Consulter la déclaration
              </button>
            </div>
          )}

          {/* List Section */}
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-end">
              <div className="flex items-center gap-2">
                <LayoutGrid size={16} className="text-slate-400" />
                <h2 className="text-[15px] font-bold text-slate-700 tracking-tight">Mes déclarations</h2>
              </div>
              <div className="flex flex-col gap-1 items-end">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Par statut</span>
                <div className="relative">
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 pr-8 text-[12px] font-bold text-slate-700 focus:outline-none appearance-none shadow-sm"
                  >
                    {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              {paginatedData.map((item, i) => (
                <Link
                  key={item.id || i}
                  href={`/employee/my-attendance/${item.id}`}
                  className="flex items-center justify-between py-4 border-b border-slate-50 last:border-0 group transition-all active:bg-slate-50"
                >
                  <div className="flex flex-col gap-0.5">
                    <p className="text-[14px] font-bold text-slate-900 tracking-tight">
                      {item.workDate ? format(new Date(item.workDate), 'dd MMM.', { locale: fr }) : 'Date inconnue'} — {item.hours || 0}h
                    </p>
                    <p className="text-[12px] font-medium text-slate-400">
                      {getOvertimeStatusLabel(item.status)}
                    </p>
                  </div>
                  <div className={`px-4 py-1 rounded-full text-[12px] font-bold tracking-tight whitespace-nowrap ${getOvertimeStatusStyle(getOvertimeStatusLabel(item.status))}`}>
                    {getOvertimeStatusLabel(item.status)}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Progress Section */}
          <div className="mt-4 pt-6 border-t border-slate-100">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[12px] font-bold text-slate-800 tracking-tight">Heures validées ce mois-{currentMonthName} {currentYear}</span>
              <span className="text-[13px] font-bold text-slate-900">{monthlyValidatedHours}h / 20h</span>
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min(100, (monthlyValidatedHours / 20) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── DESKTOP VIEW ────────────────────────────────────────────────── */}
      <div className="hidden md:flex min-h-screen bg-[#f8fafc] px-12 py-10 flex-col gap-10 font-sans max-w-full w-full">

        {/* Header Card */}
        <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-10 flex flex-col gap-8 relative">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[28px] font-bold text-slate-900 tracking-tight">Heures supplémentaires</h1>
            <p className="text-[13px] font-medium text-slate-400">
              consulter en temps réel l&apos;ensemble des déclarations d&apos;heures supplémentaires établies.
            </p>
          </div>

          <div className="flex items-center gap-6 justify-end">
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium text-slate-900 ml-0.5">Période</span>
              <div className="flex items-center gap-0 bg-white border border-slate-300 rounded-md overflow-hidden h-[38px]">
                <div className="flex items-center px-2 gap-3 text-[#173F7A]">
                  <button onClick={() => handleMonthChange('prev')} className="hover:text-blue-700"><ChevronLeft size={14} strokeWidth={3} /></button>
                  <span className="text-[13px] font-medium text-slate-700 min-w-[70px] text-center">{selectedMonth}</span>
                  <button onClick={() => handleMonthChange('next')} className="hover:text-blue-700"><ChevronRight size={14} strokeWidth={3} /></button>
                </div>
                <div className="bg-slate-100 px-3 h-full flex items-center text-[13px] font-medium text-slate-600 border-l border-slate-300 gap-2">
                  <button onClick={() => handleYearChange('prev')} className="hover:text-blue-700"><ChevronLeft size={12} strokeWidth={3} /></button>
                  <span>{selectedYear}</span>
                  <button onClick={() => handleYearChange('next')} className="hover:text-blue-700"><ChevronRight size={12} strokeWidth={3} /></button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium text-slate-900 ml-0.5">Par statut</span>
              <div className="relative group">
                <select
                  value={selectedStatus}
                  onChange={(e) => {
                    setSelectedStatus(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded-md px-4 h-[38px] min-w-[140px] text-[13px] font-medium text-slate-700 pr-10 focus:outline-none cursor-pointer hover:border-slate-400 transition-colors relative z-10 appearance-none bg-none"
                >
                  {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                  <ChevronDown size={14} className="text-slate-400" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className="flex flex-col gap-4">
          <h2 className="text-[18px] font-bold text-slate-500 px-2 tracking-tight">Toutes mes déclarations</h2>

          <div className="bg-white rounded-lg shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#173F7A] text-white">
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight">Déclaré par</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight">Période</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight">Heures déclarées</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight">Heures validées</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight text-center">Statut</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedData.length > 0 ? paginatedData.map((row, i) => (
                    <tr key={row.id || i} className="hover:bg-slate-50/30 transition-colors group">
                      <td className="px-6 py-4">
                        <span className="text-[13px] font-medium text-slate-700 block max-w-[180px]">
                          {user?.name || `Agent ${row.employeeId}`}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[13px] font-semibold text-slate-500">
                          {row.workDate ? format(new Date(row.workDate), 'dd MMM.', { locale: fr }) : '—'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[13px] font-semibold text-slate-500">{row.hours || 0}h</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-[13px] font-semibold ${row.heuresConfirmees ? 'text-[#28A745]' : 'text-slate-400'}`}>
                          {row.heuresConfirmees || 0}h
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center">
                          <StatusBadge status={row.status || 'Nouvelle'} />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Link
                          href={`/employee/my-attendance/${row.id}`}
                          className="p-2 text-[#173F7A] hover:opacity-70 transition-opacity inline-block"
                        >
                          <EyeIcon size={18} strokeWidth={1.5} />
                        </Link>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-20 text-center text-slate-400 italic text-[14px]">
                        Aucune déclaration trouvée pour ces critères.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-8 flex justify-center items-center gap-6 border-t border-slate-50 bg-slate-50/30">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="text-slate-900 disabled:text-slate-300 hover:text-blue-700 transition-colors"
              >
                <ChevronLeft size={16} strokeWidth={3} />
              </button>

              <div className="flex items-center gap-3">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(num => (
                  <button
                    key={num}
                    onClick={() => setCurrentPage(num)}
                    className={`w-10 h-10 rounded-full text-[14px] font-bold transition-all ${num === currentPage ? 'bg-[#173F7A] text-white shadow-lg' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}
                  >
                    {num}
                  </button>
                ))}
              </div>

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="text-slate-900 disabled:text-slate-300 hover:text-blue-700 transition-colors"
              >
                <ChevronRight size={16} strokeWidth={3} />
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
