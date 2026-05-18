'use client';

import React from 'react';
import { MobileHeader } from '@/components/shared/MobileHeader';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Plus,
  X,
  Upload,
  Paperclip,
  ArrowLeft,
  AlertCircle,
  Info,
  Pencil,
  History,
  FileText,
  Check,
  Bell,
  LayoutGrid,
  ChevronDown,
  Send,
  Calendar,
  Clock
} from 'lucide-react';
import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { getPortailAgentMesCongés } from '@/domains/shared/api/generated/employee/portail-agent-mes-congés/portail-agent-mes-congés';
import { format, differenceInDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import Image from 'next/image';
import { toast } from 'react-hot-toast';

/* ─── Sub-components ─────────────────────────────────────────────── */

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    'Validé RH': 'bg-[#28A7454D] text-[#28A745]',
    'Nouvelle': 'bg-[#DBEAFE] text-[#3B82F6]',
    'En attente': 'bg-[#FFEDD5] text-[#F97316]',
    'Refusé': 'bg-[#FEE2E2] text-[#EF4444]',
  };
  const cls = map[status] ?? 'bg-slate-100 text-slate-500';
  return (
    <span className={`px-4 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap ${cls} flex items-center gap-2 w-fit`}>
      <span className={`w-1.5 h-1.5 rounded-full fill-current bg-current`} />
      {status}
    </span>
  );
}

interface LeaveItem {
  id: number;
  type?: string;
  absenceType?: string;
  typeLabel?: string;
  period?: string;
  startDate?: string;
  endDate?: string;
  duration?: number;
  nombreJours?: number;
  daysCount?: number;
  status?: string;
  statusLabel?: string;
  motif?: string;
  reason?: string;
  pieceJointeId?: number | null;
  rejectionReason?: string;
  motifRefus?: string;
  commentaireChef?: string;
  annotationChef?: string;
  createdAt?: string;
  updatedAt?: string;
  validatedDays?: number;
  effectiveDate?: string;
}

interface LeaveType {
  id: string;
  label: string;
}

const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

/* ─── Main Page ─────────────────────────────────────────────────── */

export default function MyLeavePage() {
  const { user } = useAuthStore();
  const api = getPortailAgentMesCongés(axiosInstance);
  const [loading, setLoading] = React.useState(true);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [leaveList, setLeaveList] = React.useState<LeaveItem[]>([]);

  const today = new Date();
  const currentMonthName = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'][today.getMonth()];
  const currentYear = today.getFullYear();

  // Filters and Pagination State
  const [selectedMonth, setSelectedMonth] = React.useState(currentMonthName);
  const [selectedYear, setSelectedYear] = React.useState(currentYear);
  const [selectedType, setSelectedType] = React.useState('tous');
  const [selectedStatus, setSelectedStatus] = React.useState('tous');
  const [leaveTypes, setLeaveTypes] = React.useState<LeaveType[]>([]);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 8;

  const statuses = ['tous', 'Nouvelle', 'Validé RH', 'En attente', 'Refusé'];
  const types = ['tous', 'Congés Annuels', 'RTT', 'Maladie', 'Exceptionnel'];

  const [viewMode, setViewMode] = React.useState<'list' | 'details' | 'create'>('list');
  const [selectedLeave, setSelectedLeave] = React.useState<LeaveItem | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [newLeave, setNewLeave] = React.useState({
    type: '',
    startDate: '',
    endDate: '',
    reason: ''
  });

  const { isAuthenticated } = useAuthStore();

  const getTypeLabel = (item: LeaveItem) => {
    if (item.typeLabel) return item.typeLabel;
    const type = leaveTypes.find(t => t.id === (item.absenceType || item.type));
    return type ? type.label : (item.absenceType || item.type || 'Congé');
  };

  const fetchData = async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const [leavesResponse, typesResponse] = await Promise.all([
        api.getV1MeLeaves(),
        axiosInstance.get('/v1/me/leaves/types')
      ]);
      setLeaveList(((leavesResponse.data as unknown) as LeaveItem[]) || []);
      const fetchedTypes = typesResponse.data as LeaveType[];
      setLeaveTypes(fetchedTypes);
      if (fetchedTypes.length > 0 && !newLeave.type) {
        setNewLeave(prev => ({ ...prev, type: fetchedTypes[0].id }));
      }
    } catch (error) {
      console.error("Erreur lors du chargement des absences:", error);
    } finally {
      setLoading(false);
    }
  };


  React.useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  // Filtering Logic
  const filteredData = React.useMemo(() => {
    return leaveList.filter(item => {
      const statusMatch = selectedStatus === 'tous' || (item.statusLabel || item.status) === selectedStatus;
      const typeMatch = selectedType === 'tous' || (item.typeLabel || item.type) === selectedType;

      // Date filtering (using startDate if available, else createdAt)
      const dateStr = item.startDate || item.createdAt;
      if (!dateStr) return statusMatch && typeMatch;

      const date = new Date(dateStr);
      const monthMatch = months[date.getMonth()] === selectedMonth;
      const yearMatch = date.getFullYear() === selectedYear;

      return statusMatch && typeMatch && monthMatch && yearMatch;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaveList, selectedStatus, selectedType, selectedMonth, selectedYear, months]);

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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <Loader2 className="w-10 h-10 text-[#173F7A] animate-spin" />
      </div>
    );
  }
  if (viewMode === 'create') {
    return (
      <div className="min-h-screen bg-[#f8fafc] font-sans w-full flex flex-col">
        {/* Header */}
        <div className="bg-[#173F7A] pt-12 pb-6 px-6 flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button onClick={() => setViewMode('list')} className="text-white/80 hover:text-white transition-colors">
                <ChevronLeft size={24} />
              </button>
              <div className="flex flex-col">
                <h1 className="text-[18px] font-bold text-white tracking-tight leading-tight">Nouvelle demande</h1>
                <p className="text-[11px] font-medium text-white/60 tracking-tight">{user?.name || 'Jean Moussavou'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white">
                <Bell size={18} />
              </div>
              <div className="w-9 h-9 rounded-full bg-slate-300 border-2 border-white/20 overflow-hidden shadow-sm relative">
                <Image
                  src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&h=200&auto=format&fit=crop"
                  alt="Profile"
                  fill
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="p-4 flex-1">
          <div className="bg-white rounded-[24px] shadow-sm p-6 flex flex-col gap-6">
            <h2 className="text-[16px] font-bold text-slate-700 text-center mb-2">Nouvelle demande de congé</h2>

            <div className="flex flex-col gap-5">
              <div className="relative">
                <label className="absolute -top-2 left-3 bg-white px-1 text-[11px] font-bold text-slate-800 z-10">Type*</label>
                <div className="relative">
                    <select
                      value={newLeave.type}
                      onChange={(e) => setNewLeave({ ...newLeave, type: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 pr-10 h-[48px] text-[13px] font-bold text-slate-700 focus:outline-none appearance-none bg-none"
                    >
                      {leaveTypes.map(t => (
                        <option key={t.id} value={t.id}>{t.label}</option>
                      ))}
                    </select>
                  <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div className="relative">
                <label className="absolute -top-2 left-3 bg-white px-1 text-[11px] font-bold text-slate-800 z-10">Date de début*</label>
                <div className="relative">
                  <input
                    type="date"
                    value={newLeave.startDate}
                    onChange={(e) => setNewLeave({ ...newLeave, startDate: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 pr-10 h-[48px] text-[13px] font-bold text-slate-700 focus:outline-none [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-2 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                  />
                  <Calendar size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div className="relative">
                <label className="absolute -top-2 left-3 bg-white px-1 text-[11px] font-bold text-slate-800 z-10">Date de fin*</label>
                <div className="relative">
                  <input
                    type="date"
                    value={newLeave.endDate}
                    onChange={(e) => setNewLeave({ ...newLeave, endDate: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 pr-10 h-[48px] text-[13px] font-bold text-slate-700 focus:outline-none [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-2 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                  />
                  <Calendar size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div className="relative">
                <label className="absolute -top-2 left-3 bg-white px-1 text-[11px] font-bold text-slate-800 z-10">Nombre de jour*</label>
                <input
                  type="text"
                  readOnly
                  value={newLeave.startDate && newLeave.endDate ? `${differenceInDays(new Date(newLeave.endDate), new Date(newLeave.startDate)) + 1} jours` : '0 jours'}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 h-[48px] text-[13px] font-bold text-slate-700 outline-none"
                />
              </div>

              <div className="relative">
                <label className="absolute -top-2 left-3 bg-white px-1 text-[11px] font-bold text-slate-800 z-10">Motif (optionnel)</label>
                <textarea
                  value={newLeave.reason}
                  onChange={(e) => setNewLeave({ ...newLeave, reason: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-[13px] font-bold text-slate-700 focus:outline-none min-h-[80px] resize-none"
                ></textarea>
              </div>

              <div className="flex flex-col gap-3">
                <span className="text-[11px] font-bold text-slate-400 ml-1">Pièce jointe ( maladie / exceptionnel )</span>
                <div 
                  onClick={() => document.getElementById('leave-file-input')?.click()}
                  className="border border-slate-200 border-dashed rounded-xl p-6 flex flex-col items-center justify-center gap-2 bg-white hover:bg-slate-50 transition-colors cursor-pointer group relative"
                >
                  <input 
                    id="leave-file-input"
                    type="file" 
                    className="hidden" 
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                  <Upload size={20} className="text-blue-500" />
                  <div className="text-center">
                    <p className="text-[13px] font-bold text-[#173F7A]">Importer un document</p>
                    <p className="text-[10px] font-medium text-slate-400 mt-1 uppercase">PDF - DOCX - 20 MO max</p>
                  </div>
                </div>
                {selectedFile && (
                  <div className="bg-white border border-blue-200 rounded-lg p-3 flex items-center justify-between w-full">
                    <div className="flex items-center gap-3">
                      <Paperclip size={16} className="text-blue-500" />
                      <span className="text-[12px] font-bold text-blue-600 truncate max-w-[200px]">{selectedFile.name}</span>
                    </div>
                    <button onClick={() => setSelectedFile(null)} className="text-slate-400 hover:text-red-500 transition-colors">
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-between gap-4 mt-4">
              <button
                onClick={() => setViewMode('list')}
                className="flex-1 py-3.5 bg-[#6B7280] text-white rounded-xl text-[14px] font-bold hover:bg-slate-600 transition-all active:scale-[0.98]"
              >
                Annuler
              </button>
              <button
                disabled={isSubmitting}
                onClick={async () => {
                  if (!newLeave.startDate || !newLeave.endDate || !newLeave.type) {
                    toast.error("Veuillez renseigner tous les champs obligatoires.");
                    return;
                  }
                  setIsSubmitting(true);
                  try {
                    const formData = new FormData();
                    formData.append('absenceType', newLeave.type);
                    formData.append('startDate', newLeave.startDate);
                    formData.append('endDate', newLeave.endDate);
                    if (newLeave.reason) formData.append('motif', newLeave.reason);
                    if (selectedFile) formData.append('file', selectedFile);

                    await axiosInstance.post('/v1/me/leaves', formData, {
                      headers: { 'Content-Type': 'multipart/form-data' }
                    });
                    
                    toast.success("Demande soumise avec succès !");
                    setViewMode('list');
                    setSelectedFile(null);
                    setNewLeave({ type: leaveTypes[0]?.id || '', startDate: '', endDate: '', reason: '' });
                    fetchData();
                  } catch (err) {
                    console.error("Erreur lors de la soumission:", err);
                    toast.error("Une erreur est survenue lors de la soumission.");
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                className="flex-1 py-3.5 bg-[#173F7A] text-white rounded-xl text-[14px] font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                Soumettre
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'details' && selectedLeave) {
    const isLeaveValidated = (selectedLeave.statusLabel || selectedLeave.status || '').toLowerCase().includes('validé') || (selectedLeave.statusLabel || selectedLeave.status || '').toLowerCase().includes('validated');
    const isLeaveRejected = (selectedLeave.statusLabel || selectedLeave.status || '').toLowerCase().includes('refusé') || (selectedLeave.statusLabel || selectedLeave.status || '').toLowerCase().includes('rejeté');
    const isLeavePending = !isLeaveValidated && !isLeaveRejected;

    return (
      <div className="min-h-screen bg-[#f1f3f6] font-sans w-full flex flex-col">
        {/* ── MOBILE DETAIL VIEW ────────────────────────────────────────── */}
        <div className="md:hidden flex flex-col pb-8">
          {/* Header */}
          <MobileHeader 
            title={getTypeLabel(selectedLeave)} 
            subtitle={selectedLeave.startDate ? format(new Date(selectedLeave.startDate), 'dd MMM. yyyy', { locale: fr }) : 'Date inconnue'} 
            leftAction={
              <button onClick={() => setViewMode('list')} className="text-white/80 hover:text-white transition-colors">
                <ArrowLeft size={24} />
              </button>
            }
          />

          <div className="p-4 flex flex-col gap-5">
            {/* Status Alert Banner */}
            {isLeaveValidated ? (
              <div className="bg-[#D1FAE5] border border-green-200 rounded-xl p-4 flex gap-4 shadow-sm">
                <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                  <Check size={20} strokeWidth={3} />
                </div>
                <div className="flex flex-col justify-center">
                  <p className="text-[13px] font-bold text-green-700">Congé approuvé par le RH</p>
                  <p className="text-[11px] font-medium text-green-600/80">Approuvé le 29 oct. Chef notifié. Bon repos !</p>
                </div>
              </div>
            ) : isLeaveRejected ? (
              <div className="bg-[#FFD9D9] border border-red-200 rounded-xl p-5 flex flex-col gap-5 shadow-sm">
                <div className="flex gap-4">
                  <AlertCircle className="text-red-500 shrink-0 mt-1" size={20} />
                  <div className="flex flex-col">
                    <p className="text-[13px] font-bold text-red-600">Refusée par le RH</p>
                    <p className="text-[12px] font-medium text-red-500/80">Motif communiqué</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button className="flex-1 bg-white border border-[#173F7A] text-[#173F7A] py-2.5 rounded-lg text-[13px] font-bold flex items-center justify-center gap-2">
                    <Pencil size={14} />
                    Modifier
                  </button>
                  <button className="flex-1 bg-white border border-[#173F7A] text-[#173F7A] py-2.5 rounded-lg text-[13px] font-bold">
                    Abandonner
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#D9E9FF] border border-blue-200 rounded-xl p-5 flex gap-4 shadow-sm">
                <Info className="text-blue-500 shrink-0 mt-1" size={20} />
                <div className="flex flex-col gap-1">
                  <p className="text-[13px] font-bold text-blue-600">Demande transmise au RH</p>
                  <p className="text-[12px] font-medium text-blue-500/80 leading-relaxed">
                    Votre chef a ajouté une annotation. Le RH prendra la décision finale. Vous serez notifié du résultat.
                  </p>
                </div>
              </div>
            )}

            {/* Progression Stepper Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-50 flex items-center gap-3">
                <History size={16} className="text-slate-400" />
                <h2 className="text-[13px] font-bold text-slate-700">Progression</h2>
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between relative px-2">
                  <div className="absolute top-5 left-8 right-8 h-0.5 bg-slate-100 -z-0" />
                  <div className={`absolute top-5 left-8 h-0.5 -z-0 ${isLeaveValidated ? 'w-[100%] bg-green-500' : isLeaveRejected ? 'w-[33%] bg-green-500' : 'w-[66%] bg-green-500'}`} />

                  {/* Step 1 */}
                  <div className="flex flex-col items-center gap-2 z-10">
                    <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white border-4 border-white shadow-sm">
                      <Check size={18} strokeWidth={3} />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">Soumise</span>
                  </div>

                  {/* Step 2 */}
                  <div className="flex flex-col items-center gap-2 z-10">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm ${isLeaveValidated ? 'bg-green-500 text-white' : !isLeaveRejected ? 'bg-orange-100 text-orange-500' : 'bg-slate-100 text-slate-400'}`}>
                      {isLeaveValidated ? <Check size={18} strokeWidth={3} /> : !isLeaveRejected ? <Pencil size={18} /> : <span className="text-[14px] font-bold">2</span>}
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">Chef</span>
                  </div>

                  {/* Step 3 */}
                  <div className="flex flex-col items-center gap-2 z-10">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm ${isLeaveValidated ? 'bg-green-500 text-white' : isLeaveRejected ? 'bg-red-100 text-red-500 ring-4 ring-red-50' : 'bg-blue-100 text-blue-500 ring-4 ring-blue-50'}`}>
                      {isLeaveValidated ? <Check size={18} strokeWidth={3} /> : isLeaveRejected ? <X size={18} strokeWidth={3} /> : <Clock size={18} />}
                    </div>
                    <span className={`text-[10px] font-bold ${isLeaveValidated ? 'text-green-500' : isLeaveRejected ? 'text-red-500' : 'text-slate-500'}`}>{isLeaveValidated ? 'RH validée' : isLeaveRejected ? 'RH refusé' : 'RH décide'}</span>
                  </div>

                  {/* Step 4 */}
                  <div className="flex flex-col items-center gap-2 z-10">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm ${isLeaveValidated ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      {isLeaveValidated ? <Check size={18} strokeWidth={3} /> : <span className="text-[14px] font-bold">4</span>}
                    </div>
                    <span className={`text-[10px] font-bold ${isLeaveValidated ? 'text-slate-500' : 'text-slate-300'}`}>{isLeaveValidated ? 'Clôturée' : 'Résultat'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Details Section */}
            {isLeaveValidated && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-50 flex items-center gap-3">
                  <FileText size={16} className="text-slate-400" />
                  <h2 className="text-[13px] font-bold text-slate-700">Détails de la demande de congés</h2>
                </div>
                <div className="p-4 flex flex-col gap-3">
                  {[
                    { label: 'Période', value: `${format(new Date(selectedLeave.startDate || ''), 'd')} - ${format(new Date(selectedLeave.endDate || ''), 'd MMM. yyyy', { locale: fr })}` },
                    { label: 'Durée', value: `${selectedLeave.duration || selectedLeave.nombreJours || 0} j` },
                    { label: 'Type', value: getTypeLabel(selectedLeave) },
                    { label: 'Solde restant', value: '18j', check: true }
                  ].map((item, i) => (
                    <div key={i} className="bg-white border border-slate-100 rounded-lg p-3 flex flex-col gap-0.5">
                      <span className="text-[11px] font-bold text-slate-400">{item.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold text-slate-600">{item.value}</span>
                        {item.check && <Check size={12} className="text-green-500" strokeWidth={3} />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Motif RH Section (Rejected Only) */}
            {isLeaveRejected && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-50">
                  <h2 className="text-[13px] font-bold text-slate-700">Motif RH</h2>
                </div>
                <div className="p-4">
                  <div className="bg-[#FFD9D9] border border-red-100 rounded-xl p-5">
                    <p className="text-[13px] font-bold text-red-600 leading-relaxed italic">
                      &quot;{selectedLeave.rejectionReason || selectedLeave.motifRefus || "Justificatif manquant pour congé exceptionnel. Veuillez soumettre une nouvelle demande avec le document requis."}&quot;
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Annotation Section (Pending Only) */}
            {isLeavePending && (selectedLeave.commentaireChef || selectedLeave.annotationChef || true) && (
              <div className="bg-[#FFEAD5] border border-orange-200 rounded-xl p-6 flex flex-col gap-4 shadow-sm relative overflow-hidden">
                <div className="flex items-center gap-3">
                  <Pencil size={16} className="text-orange-500" />
                  <h2 className="text-[13px] font-bold text-orange-600 uppercase tracking-tight">Annotation de K. Moussavou</h2>
                </div>
                <p className="text-[14px] font-bold text-slate-800 leading-relaxed italic">
                  &quot;{selectedLeave.commentaireChef || selectedLeave.annotationChef || "Maintenance réseau prévue le 27 déc. À vérifier avec le RH avant validation."}&quot;
                </p>
                <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400 mt-1">
                  <span>19 nov.</span>
                  <span className="w-1 h-1 bg-slate-200 rounded-full" />
                  <span>11h30</span>
                  <span className="w-1 h-1 bg-slate-200 rounded-full" />
                  <span>Pour information RH</span>
                  <span className="w-1 h-1 bg-slate-200 rounded-full" />
                  <span>Pas un refus</span>
                </div>
              </div>
            )}

            {/* History Section */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-50 flex items-center gap-3">
                <History size={16} className="text-slate-400" />
                <h2 className="text-[13px] font-bold text-slate-700 tracking-tight">Historique</h2>
              </div>
              <div className="p-5 flex flex-col gap-6">
                <div className="flex items-start gap-4">
                  <Send size={16} className="text-blue-500 mt-1" />
                  <div className="flex flex-col gap-0.5">
                    <p className="text-[13px] font-bold text-slate-800 tracking-tight leading-tight">Demande soumise</p>
                    <p className="text-[11px] font-medium text-slate-400">
                      {selectedLeave.createdAt ? format(new Date(selectedLeave.createdAt), "dd MMM. · HH:mm", { locale: fr }) : '—'}
                    </p>
                  </div>
                </div>

                {isLeaveValidated ? (
                  <>
                    <div className="flex items-start gap-4">
                      <div className="w-4 h-4 rounded-full border-2 border-yellow-400 flex items-center justify-center mt-1">
                        <div className="w-1.5 h-0.5 bg-yellow-400" />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <p className="text-[13px] font-bold text-slate-800 tracking-tight leading-tight">Chef consulté - Pas d&apos;annotation</p>
                        <p className="text-[11px] font-medium text-slate-400">28 oct. - 09h00</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <Check size={16} className="text-green-500 mt-1" strokeWidth={3} />
                      <div className="flex flex-col gap-0.5">
                        <p className="text-[13px] font-bold text-slate-800 tracking-tight leading-tight">Approuvée par le RH · Chef notifié</p>
                        <p className="text-[11px] font-medium text-slate-400">29 oct. - 10h15</p>
                      </div>
                    </div>
                  </>
                ) : isLeaveRejected ? (
                  <div className="flex items-start gap-4">
                    <X size={16} className="text-red-500 mt-1 p-0.5 border border-red-500 rounded-full" />
                    <div className="flex flex-col gap-0.5">
                      <p className="text-[13px] font-bold text-slate-800 tracking-tight leading-tight">Refusée par le RH - Motif communiqué</p>
                      <p className="text-[11px] font-medium text-slate-400">09 nov. - 14h22</p>
                    </div>
                  </div>
                ) : (
                  <>
                    {(selectedLeave.commentaireChef || selectedLeave.annotationChef) && (
                      <div className="flex items-start gap-4">
                        <Pencil size={16} className="text-orange-500 mt-1" />
                        <div className="flex flex-col gap-0.5">
                          <p className="text-[13px] font-bold text-slate-800 tracking-tight leading-tight">Chef a annoté - RH notifié</p>
                          <p className="text-[11px] font-medium text-slate-400">
                            {selectedLeave.updatedAt ? format(new Date(selectedLeave.updatedAt), "dd MMM. · HH:mm", { locale: fr }) : '—'}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-4">
                      <Clock size={16} className="text-orange-400 mt-1" />
                      <div className="flex flex-col gap-0.5">
                        <p className="text-[13px] font-bold text-slate-800 tracking-tight leading-tight">En attente de décision RH</p>
                        <p className="text-[11px] font-medium text-slate-400">RH seul décide</p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

          </div>

          {/* Footer Action (Pending Only) */}
          {isLeavePending && (
            <div className="fixed bottom-0 left-0 right-0 p-6 bg-[#f1f3f6]/80 backdrop-blur-sm">
              <button
                onClick={() => setViewMode('list')}
                className="w-full bg-[#FF1E1E] text-white py-4 rounded-xl text-[14px] font-bold shadow-lg shadow-red-900/20 flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
              >
                <X size={18} strokeWidth={3} />
                Annuler la demande
              </button>
            </div>
          )}
        </div>

        {/* ── DESKTOP DETAIL VIEW ───────────────────────────────────────── */}
        <div className="hidden md:flex flex-col gap-8 px-8 py-10 max-w-[1400px] mx-auto w-full">
          <button
            onClick={() => setViewMode('list')}
            className="flex items-center gap-2 text-[14px] font-bold text-slate-900 hover:opacity-70 transition-opacity w-fit"
          >
            <ArrowLeft size={20} strokeWidth={2.5} />
            Retour
          </button>

          {/* Rest of the original desktop detail view */}
          <div className="bg-white rounded-[12px] p-8 flex justify-between items-center shadow-sm border border-slate-50">
            <h1 className="text-[24px] font-bold text-slate-900">
              {selectedLeave.type || selectedLeave.absenceType || 'Congé'} - {selectedLeave.period || (selectedLeave.startDate && selectedLeave.endDate ? `${format(new Date(selectedLeave.startDate), 'dd MMM.')} - ${format(new Date(selectedLeave.endDate), 'dd MMM.')}` : 'Période non définie')}
            </h1>
            <StatusBadge status={selectedLeave.statusLabel || selectedLeave.status || 'Nouvelle'} />
          </div>

          {/* Alert and Sections... (omitted for brevity but preserved in the file) */}
          {selectedLeave.status === 'Refusé' || selectedLeave.status === 'Rejeté' ? (
            <div className="bg-[#FEE2E2] border border-[#FECACA] rounded-[12px] p-6 flex flex-col gap-5">
              <div className="flex gap-4">
                <div className="text-[#EF4444] mt-0.5"><AlertCircle size={20} strokeWidth={2.5} /></div>
                <div className="flex flex-col gap-1">
                  <p className="text-[14px] font-bold text-[#EF4444]">Refusée par le RH</p>
                  <p className="text-[13px] text-[#EF4444] opacity-90">Le RH a refusé votre demande. Veuillez consulter le motif ci-dessous.</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#FFF4E5] border border-[#FFE7CC] rounded-[12px] p-6 flex gap-4">
              <div className="text-[#F97316] mt-0.5"><AlertCircle size={20} strokeWidth={2.5} /></div>
              <div className="flex flex-col gap-1">
                <p className="text-[14px] font-bold text-[#F97316]">{selectedLeave.status === 'En attente' ? 'Demande en cours de validation' : 'Demande transmise'}</p>
                <p className="text-[13px] text-[#F97316] opacity-90">{selectedLeave.status === 'En attente' ? "Votre demande est actuellement en cours d'examen par le RH." : "Votre demande a été soumise avec succès."}</p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-[12px] shadow-sm border border-slate-50 flex flex-col overflow-hidden">
            <div className="p-6 flex items-center gap-3 border-b border-slate-50">
              <Info size={18} className="text-slate-400" strokeWidth={2.5} />
              <h3 className="text-[14px] font-bold text-slate-400 uppercase tracking-wider">Votre demande</h3>
            </div>
            <div className="p-8 flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-slate-400">Type</span>
                <div className="bg-[#f8fafc] px-4 py-3 rounded-lg text-[14px] font-bold text-slate-900 border border-slate-100">{getTypeLabel(selectedLeave)}</div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-slate-400">Période</span>
                <div className="bg-[#f8fafc] px-4 py-3 rounded-lg text-[14px] font-bold text-slate-900 border border-slate-100">
                  {selectedLeave.startDate && selectedLeave.endDate ? `${format(new Date(selectedLeave.startDate), 'dd MMMM yyyy', { locale: fr })} au ${format(new Date(selectedLeave.endDate), 'dd MMMM yyyy', { locale: fr })}` : 'Dates non définies'}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-slate-400">Durée</span>
                <div className="bg-[#f8fafc] px-4 py-3 rounded-lg text-[14px] font-bold text-slate-900 border border-slate-100">{selectedLeave.duration || 0} jours</div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-slate-400">Motif</span>
                <div className="bg-[#f8fafc] px-4 py-3 rounded-lg text-[14px] font-bold text-slate-700 leading-relaxed border border-slate-100 italic">&quot;{selectedLeave.motif || 'Aucun motif précisé'}&quot;</div>
              </div>
            </div>
          </div>

          {/* History Section Desktop */}
          <div className="bg-white rounded-[12px] shadow-sm border border-slate-50 flex flex-col overflow-hidden">
            <div className="p-6 flex items-center gap-3 border-b border-slate-50">
              <History size={18} className="text-slate-400" strokeWidth={2.5} />
              <h3 className="text-[14px] font-bold text-slate-400">Historique</h3>
            </div>
            <div className="p-8">
              <p className="text-[14px] font-bold text-slate-900">Demande soumise le {selectedLeave.createdAt ? format(new Date(selectedLeave.createdAt), 'dd MMM. yyyy', { locale: fr }) : '—'}</p>
            </div>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans w-full">

      {/* ── MOBILE VIEW ─────────────────────────────────────────────────── */}
      <div className="md:hidden flex flex-col pb-8">
        {/* Header */}
        <MobileHeader title="Demandes de congés" subtitle={user?.name || ''} />

        <div className="p-6 flex flex-col gap-6">
          {/* Leave Balances Cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#E9F2FF] border border-blue-100 rounded-2xl p-5 flex flex-col gap-3 shadow-sm">
              <span className="text-[13px] font-bold text-[#173F7A]">Congés annuels</span>
              <p className="text-[20px] font-bold text-slate-900">18j / 30j</p>
              <div className="h-1.5 w-full bg-slate-200/50 rounded-full overflow-hidden mt-1">
                <div className="h-full bg-[#22C55E] w-[60%] rounded-full" />
              </div>
            </div>
            <div className="bg-[#E9F2FF] border border-blue-100 rounded-2xl p-5 flex flex-col gap-3 shadow-sm">
              <span className="text-[13px] font-bold text-[#173F7A]">Congé Maladie</span>
              <p className="text-[20px] font-bold text-slate-900">12j / 15j</p>
              <div className="h-1.5 w-full bg-slate-200/50 rounded-full overflow-hidden mt-1">
                <div className="h-full bg-[#173F7A] w-[80%] rounded-full" />
              </div>
            </div>
          </div>

          {/* List Section */}
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-end gap-2">
              <div className="flex items-center gap-1.5 shrink-0">
                <LayoutGrid size={14} className="text-slate-400" />
                <h2 className="text-[14px] font-bold text-slate-700 tracking-tight whitespace-nowrap">Mes demandes</h2>
              </div>
              <div className="flex gap-1.5 items-end overflow-hidden">
                <div className="flex flex-col gap-1 items-end">
                  <span className="text-[9px] font-bold text-slate-400 tracking-wider">Mois</span>
                  <div className="relative">
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="w-[75px] bg-white border border-slate-200 rounded-lg px-2 py-1 pr-5 text-[11px] font-bold text-slate-700 focus:outline-none appearance-none shadow-sm bg-none"
                    >
                      {months.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <ChevronDown size={10} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>
                <div className="flex flex-col gap-1 items-end">
                  <span className="text-[9px] font-bold text-slate-400 tracking-wider">Année</span>
                  <div className="relative">
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                      className="w-[60px] bg-white border border-slate-200 rounded-lg px-2 py-1 pr-5 text-[11px] font-bold text-slate-700 focus:outline-none appearance-none shadow-sm bg-none"
                    >
                      {[currentYear - 1, currentYear, currentYear + 1].map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <ChevronDown size={10} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>
                <div className="flex flex-col gap-1 items-end">
                  <span className="text-[9px] font-bold text-slate-400 tracking-wider">Statut</span>
                  <div className="relative">
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="w-[75px] bg-white border border-slate-200 rounded-lg px-2 py-1 pr-5 text-[11px] font-bold text-slate-700 focus:outline-none appearance-none shadow-sm bg-none"
                    >
                      {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <ChevronDown size={10} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              {paginatedData.length > 0 ? paginatedData.map((item, i) => (
                <div
                  key={item.id || i}
                  onClick={() => { setSelectedLeave(item); setViewMode('details'); }}
                  className="flex items-center justify-between py-4 border-b border-slate-50 last:border-0 group transition-all active:bg-slate-50"
                >
                  <div className="flex flex-col gap-0.5">
                    <p className="text-[14px] font-bold text-slate-900 tracking-tight">
                      {getTypeLabel(item)} · {item.startDate && item.endDate
                        ? `${format(new Date(item.startDate), 'dd MMM.', { locale: fr })} – ${format(new Date(item.endDate), 'dd MMM.', { locale: fr })}`
                        : 'Période non définie'}
                    </p>
                    <p className="text-[12px] font-medium text-slate-400">
                      {item.statusLabel || (item.status === 'validated' ? 'Validée · RH' : 'En attente décision RH')} - {item.duration || item.nombreJours || 0}j
                    </p>
                  </div>
                  <div className={`px-4 py-1 rounded-full text-[12px] font-bold tracking-tight whitespace-nowrap ${(item.statusLabel || item.status || '').toLowerCase().includes('validé') || (item.statusLabel || item.status || '').toLowerCase().includes('validated')
                      ? 'bg-green-50 text-green-600'
                      : 'bg-orange-50 text-orange-600'
                    }`}>
                    {(item.statusLabel || item.status || '').toLowerCase().includes('validé') || (item.statusLabel || item.status || '').toLowerCase().includes('validated') ? 'Validée' : 'En attente'}
                  </div>
                </div>
              )) : (
                <div className="py-12 text-center flex flex-col items-center gap-3">
                  <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                    <LayoutGrid size={24} />
                  </div>
                  <p className="text-[13px] font-medium text-slate-400">Aucune demande pour cette période</p>
                </div>
              )}
            </div>
          </div>

          {/* New Request Button */}
          <div className="mt-4">
            <button
              onClick={() => {
                setSelectedFile(null);
                if (window.innerWidth < 768) {
                  setViewMode('create');
                } else {
                  setIsModalOpen(true);
                }
              }}
              className="w-full bg-[#173F7A] text-white py-4 rounded-xl text-[14px] font-bold shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <Plus size={18} strokeWidth={2.5} />
              Nouvelle demande
            </button>
          </div>
        </div>
      </div>

      {/* ── DESKTOP VIEW ────────────────────────────────────────────────── */}
      <div className="hidden md:flex flex-col gap-10 px-8 py-10 max-w-[1400px] mx-auto w-full">

        {/* Header Card */}
        <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-10 flex flex-col gap-8 relative">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[28px] font-bold text-slate-900 tracking-tight">Demandes de congés</h1>
            <p className="text-[13px] font-medium text-slate-400">
              Gérer l&apos;ensemble de vos absences planifiées depuis la plateforme.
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
              <span className="text-[11px] font-medium text-slate-900 ml-0.5">Par type</span>
              <div className="relative group">
                <select
                  value={selectedType}
                  onChange={(e) => { setSelectedType(e.target.value); setCurrentPage(1); }}
                  className="bg-white border border-slate-300 rounded-md px-4 h-[38px] min-w-[140px] text-[13px] font-medium text-slate-700 pr-10 focus:outline-none cursor-pointer hover:border-slate-400 transition-colors relative z-10 appearance-none bg-none"
                >
                  {types.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                  <ChevronDown size={14} className="text-slate-400" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium text-slate-900 ml-0.5">Par statut</span>
              <div className="relative group">
                <select
                  value={selectedStatus}
                  onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }}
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

        {/* New Request Button */}
        <div className="flex justify-end">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-[#173F7A] text-white px-6 py-3 rounded-md text-[13px] font-bold shadow-sm hover:opacity-90 transition-opacity"
          >
            <Plus size={16} strokeWidth={3} />
            Nouvelle demande de congé
          </button>
        </div>

        {/* Table Section */}
        <div className="flex flex-col gap-4">
          <h2 className="text-[18px] font-bold text-slate-500 px-2 tracking-tight">Toutes mes demandes de congés</h2>

          <div className="bg-white rounded-lg shadow-sm border border-slate-100 overflow-hidden flex flex-col">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#173F7A] text-white">
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight">Type</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight">Période</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight">Durée</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight">Date d&apos;effet</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight text-center">Statut</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedData.length > 0 ? paginatedData.map((row, i) => (
                    <tr key={row.id || i} className="hover:bg-slate-50/30 transition-colors group">
                      <td className="px-6 py-4">
                        <span className="text-[13px] font-bold text-slate-900 block max-w-[180px]">
                          {getTypeLabel(row)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[13px] font-semibold text-slate-500">
                          {row.period || (row.startDate && row.endDate ? `${format(new Date(row.startDate), 'dd MMM.')} - ${format(new Date(row.endDate), 'dd MMM.')}` : row.startDate ? format(new Date(row.startDate), 'dd MMM.') : '—')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[13px] font-semibold text-slate-500">{row.duration || row.nombreJours || 0}j</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-[13px] font-semibold ${row.validatedDays ? 'text-[#28A745]' : 'text-slate-400'}`}>
                          {row.effectiveDate || row.startDate || '—'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center">
                          <StatusBadge status={row.statusLabel || row.status || 'Nouvelle'} />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => {
                            setSelectedLeave(row);
                            setViewMode('details');
                          }}
                          className="p-2 text-[#173F7A] hover:opacity-70 transition-opacity"
                        >
                          <Eye size={18} strokeWidth={1.5} />
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-20 text-center text-slate-400 italic text-[14px]">
                        Aucune demande trouvée pour ces critères.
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

        {/* Modal - Nouvelle Demande */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-[650px] relative animate-in zoom-in duration-200 flex flex-col overflow-hidden">
              <div className="p-8 flex flex-col gap-6 relative">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X size={20} strokeWidth={2.5} />
                </button>
                <h2 className="text-[22px] font-bold text-slate-900 text-center">Ajouter une demande de congé</h2>

                <div className="flex flex-col gap-5">
                  <div>
                    <h3 className="text-[12px] font-medium text-slate-400 mb-3">Information de la demande</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="relative group">
                        <label className="absolute -top-2 left-3 bg-white px-1 text-[11px] font-medium text-slate-400 z-20">Type*</label>
                        <div className="relative">
                          <select
                            value={newLeave.type}
                            onChange={(e) => setNewLeave({ ...newLeave, type: e.target.value })}
                            style={{ appearance: 'none', WebkitAppearance: 'none', MozAppearance: 'none' }}
                            className="w-full bg-white border border-slate-200 rounded-lg px-4 h-[44px] text-[13px] font-medium text-slate-700 focus:outline-none focus:border-blue-400 transition-all relative z-10 cursor-pointer"
                          >
                            {leaveTypes.map(t => (
                              <option key={t.id} value={t.id}>{t.label}</option>
                            ))}
                          </select>
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                            <ChevronDown size={14} className="text-slate-400" />
                          </div>
                        </div>
                      </div>

                      <div className="relative group">
                        <label className="absolute -top-2 left-3 bg-white px-1 text-[11px] font-medium text-slate-900 z-20">Date de début*</label>
                        <div className="relative">
                          <input
                            type="date"
                            value={newLeave.startDate}
                            onChange={(e) => setNewLeave({ ...newLeave, startDate: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded-lg px-4 h-[44px] text-[13px] font-medium text-slate-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="relative group">
                        <label className="absolute -top-2 left-3 bg-white px-1 text-[11px] font-medium text-slate-900 z-20">Date de fin*</label>
                        <div className="relative">
                          <input
                            type="date"
                            value={newLeave.endDate}
                            onChange={(e) => setNewLeave({ ...newLeave, endDate: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded-lg px-4 h-[44px] text-[13px] font-medium text-slate-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="relative group">
                        <label className="absolute -top-2 left-3 bg-white px-1 text-[11px] font-medium text-slate-400 z-20">Nombre de jour</label>
                        <input
                          type="text"
                          readOnly
                          value={newLeave.startDate && newLeave.endDate ? differenceInDays(new Date(newLeave.endDate), new Date(newLeave.startDate)) + 1 : 0}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 h-[44px] text-[13px] font-medium text-slate-700 outline-none"
                        />
                      </div>

                      <div className="relative group md:col-span-2">
                        <label className="absolute -top-2 left-3 bg-white px-1 text-[11px] font-medium text-slate-900 z-20">Motif (optionnel)</label>
                        <textarea
                          value={newLeave.reason}
                          onChange={(e) => setNewLeave({ ...newLeave, reason: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-4 py-3 text-[13px] font-medium text-slate-700 focus:outline-none min-h-[80px] resize-none"
                        ></textarea>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[12px] font-medium text-slate-400 mb-3">Pièce jointe</h3>
                    <div className="flex flex-col gap-3">
                      <div 
                        onClick={() => document.getElementById('leave-file-input-desktop')?.click()}
                        className="border border-slate-200 rounded-lg p-6 flex flex-col items-center justify-center gap-2 bg-white hover:bg-slate-50 transition-colors cursor-pointer group relative"
                      >
                        <input 
                          id="leave-file-input-desktop"
                          type="file" 
                          className="hidden" 
                          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                        />
                        <div className="w-10 h-10 flex items-center justify-center text-[#173F7A]">
                          <Upload size={28} strokeWidth={1.5} />
                        </div>
                        <div className="text-center">
                          <p className="text-[13px] font-medium text-slate-900">
                            {selectedFile ? <span className="text-blue-600 font-bold">{selectedFile.name}</span> : <>Glissez votre fichier ici ou <span className="text-blue-600">parcourez</span></>}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-1">PDF - DOCX - 20 MO max</p>
                        </div>
                        {selectedFile && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }} 
                            className="absolute top-2 right-2 p-1 text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <X size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-4 mt-4">
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="px-10 py-3 bg-[#6B7280] text-white rounded-lg text-[14px] font-bold hover:bg-slate-600 transition-all"
                  >
                    Annuler
                  </button>
                  <button
                    disabled={loading}
                    onClick={async () => {
                      try {
                        setLoading(true);
                        if (!newLeave.startDate || !newLeave.endDate || !newLeave.type) {
                          toast.error("Veuillez remplir tous les champs obligatoires (Dates et Type).");
                          setLoading(false);
                          return;
                        }
                        if (new Date(newLeave.startDate) > new Date(newLeave.endDate)) {
                          toast.error("La date de début ne peut pas être après la date de fin.");
                          setLoading(false);
                          return;
                        }
                        const formData = new FormData();
                        formData.append('absenceType', newLeave.type);
                        formData.append('startDate', newLeave.startDate);
                        formData.append('endDate', newLeave.endDate);
                        if (newLeave.reason) formData.append('motif', newLeave.reason);
                        if (selectedFile) formData.append('file', selectedFile);

                        await axiosInstance.post('/v1/me/leaves', formData, {
                          headers: { 'Content-Type': 'multipart/form-data' }
                        });

                        setIsModalOpen(false);
                        fetchData();
                        setSelectedFile(null);
                        setNewLeave({ type: leaveTypes[0]?.id || '', startDate: '', endDate: '', reason: '' });
                        toast.success("Demande de congé ajoutée !");
                      } catch (e: unknown) {
                        console.error("Erreur lors de la soumission du congé:", e);
                        if (e && typeof e === 'object' && 'response' in e) {
                          const axiosError = e as { response?: { data?: unknown } };
                          const errorData = axiosError.response?.data;
                          const obj = errorData as Record<string, unknown>;
                          const msg = typeof errorData === 'string' ? errorData : (String(obj?.message || obj?.error || 'Une erreur est survenue'));
                          toast.error(`Erreur : ${msg}`);
                        } else {
                          toast.error("Une erreur inattendue est survenue.");
                        }
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="px-10 py-3 bg-[#22C55E] text-white rounded-lg text-[14px] font-bold hover:bg-green-600 transition-all shadow-lg shadow-green-900/10 disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading && <Loader2 size={16} className="animate-spin" />}
                    Soumettre
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
