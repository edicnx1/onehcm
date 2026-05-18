'use client';

import React from 'react';
import { MobileHeader } from '@/components/shared/MobileHeader';
import { 
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  MoreHorizontal,
  Eye,
  XCircle,
  ChevronDown,
  Check,
  Menu
} from 'lucide-react';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { useMyRequestsStore } from '@/domains/employee/my-requests/store/my-requests.store';
import { useEmployeeProfile } from '@/domains/employee/profile/hooks/useEmployeeProfile';
import { UnifiedRequest } from '@/domains/employee/my-requests/types';

// Reusable Status Badge Component
const StatusBadge = ({ status }: { status: string }) => {
  const getStyles = () => {
    switch (status) {
      case 'Approuvée':
        return 'bg-[#DCFCE7] text-[#16A34A] border-[#DCFCE7]';
      case 'Soumise':
        return 'bg-[#DBEAFE] text-[#3B82F6] border-[#DBEAFE]';
      case 'En traitement':
        return 'bg-[#FFEDD5] text-[#F97316] border-[#FFEDD5]';
      case 'Rejetée':
        return 'bg-red-50 text-red-500 border-red-50';
      default:
        return 'bg-slate-100 text-slate-500 border-slate-100';
    }
  };

  return (
    <div className={`px-3 py-1 rounded-full border text-[12px] font-semibold flex items-center justify-center gap-2 w-fit ${getStyles()}`}>
      <span className={`w-1.2 h-1.2 rounded-full fill-current bg-current`}></span>
      {status}
    </div>
  );
};

export default function MyRequestsPage() {
  const { user } = useAuthStore();
  const { requests, isLoading, fetchRequests, submitLoan } = useMyRequestsStore();
  const { profile } = useEmployeeProfile();
  
  const [viewState, setViewState] = React.useState<'list' | 'category-selection' | 'details'>('list');
  const [selectedCategory, setSelectedCategory] = React.useState('');
  const [selectedRequest, setSelectedRequest] = React.useState<UnifiedRequest | null>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [dropdownOpen, setDropdownOpen] = React.useState(false);

  // Form States
  const [selectedUnit, setSelectedUnit] = React.useState<string | null>(null);
  const [selectedMonths, setSelectedMonths] = React.useState<number | null>(null);
  const [montantDevis, setMontantDevis] = React.useState('');
  const [justification, setJustification] = React.useState('');
  const [dateStr, setDateStr] = React.useState(() => new Date().toISOString().split('T')[0]);
  const [toast, setToast] = React.useState<string | null>(null);

  // Pagination State
  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 8;

  const today = new Date();
  const months = React.useMemo(() => ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'], []);
  const currentMonthName = months[today.getMonth()];
  const currentYear = today.getFullYear();

  // Filters State
  const [selectedMonth, setSelectedMonth] = React.useState(currentMonthName);
  const [selectedYear, setSelectedYear] = React.useState(currentYear);
  const [selectedType, setSelectedType] = React.useState('Tous');
  const [selectedStatus, setSelectedStatus] = React.useState('Tous');

  const types = ['Tous', 'Demande de congé', 'Heures supplémentaires', 'Demande prêt CASI'];
  const statuses = ['Tous', 'Soumise', 'Approuvée', 'En traitement', 'Rejetée'];

  React.useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const filteredRequests = requests.filter(req => {
    const typeMatch = selectedType === 'Tous' || req.type === selectedType;
    const statusMatch = selectedStatus === 'Tous' || req.status === selectedStatus;
    
    if (!req.date || req.date === '-') return typeMatch && statusMatch;
    
    const parts = req.date.split('/');
    if (parts.length !== 3) return typeMatch && statusMatch;
    
    const m = parseInt(parts[1]);
    const y = parseInt(parts[2]);
    const monthName = months[m - 1];
    
    return typeMatch && statusMatch && monthName === selectedMonth && y === selectedYear;
  });

  const totalPages = Math.ceil(filteredRequests.length / itemsPerPage) || 1;
  const displayList = filteredRequests.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const stats = React.useMemo(() => ({
    soumises: requests.filter(r => r.status === 'Soumise').length,
    traitement: requests.filter(r => r.status === 'En traitement').length,
    validees: requests.filter(r => (r.status as string) === 'Approuvée' || (r.status as string) === 'Validée').length
  }), [requests]);




  // Casi Loan Modal
  const CasiLoanModal = () => {
    if (!isModalOpen) return null;
    return (
      <>
        {/* Desktop Modal (Unchanged) */}
        <div className="hidden lg:flex fixed inset-0 z-[100] items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-[900px] overflow-hidden animate-in zoom-in-95 duration-300">
            {/* Modal Header */}
            <div className="p-8 pb-4 flex justify-center relative">
              <h2 className="text-[18px] font-bold text-slate-900 border-b-2 border-slate-900 pb-1">
                Demande prêt CASI
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute right-8 top-8 p-1.5 bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <XCircle size={24} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-10 pt-4 flex flex-col gap-8">
              <div className="grid grid-cols-2 gap-x-12 gap-y-6">
                {/* Left Column */}
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-slate-500">Nom (s) et prénom (s)</label>
                    <input 
                      type="text" 
                      readOnly
                      value={profile ? `${profile.prenom} ${profile.nom}` : ''}
                      className="h-11 px-4 rounded-xl border border-slate-100 bg-slate-100/50 outline-none text-[13px] text-slate-500 font-medium cursor-not-allowed" 
                    />
                  </div>

                  <div className="flex flex-col gap-3">
                    <label className="text-[11px] font-semibold text-slate-500">Unité</label>
                    <div className="flex items-center gap-6">
                      {['Cadre', 'Maitrise', 'Exécution'].map((unit) => (
                        <label 
                          key={unit} 
                          className="flex items-center gap-2 cursor-pointer group"
                          onClick={() => setSelectedUnit(unit)}
                        >
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                            selectedUnit === unit ? 'bg-[#173F7A] border-[#173F7A]' : 'bg-white border-slate-300 group-hover:border-blue-400'
                          }`}>
                            {selectedUnit === unit && <Check size={10} className="text-white" strokeWidth={4} />}
                          </div>
                          <span className="text-[12px] font-medium text-slate-600">{unit}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-slate-500">Montant du devis</label>
                    <input 
                      type="text" 
                      value={montantDevis}
                      onChange={(e) => setMontantDevis(e.target.value)}
                      className="h-11 px-4 rounded-xl border border-slate-100 bg-slate-50/50 outline-none focus:border-slate-300 transition-all text-[13px]" 
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-slate-500">Numéro de téléphone</label>
                    <input 
                      type="text" 
                      readOnly
                      value={profile?.telephone || ''}
                      className="h-11 px-4 rounded-xl border border-slate-100 bg-slate-100/50 outline-none text-[13px] text-slate-500 font-medium cursor-not-allowed" 
                    />
                  </div>
                </div>

                {/* Right Column */}
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-slate-500">Matricule *</label>
                    <input 
                      type="text" 
                      readOnly
                      value={profile?.matricule || ''}
                      className="h-11 px-4 rounded-xl border border-slate-100 bg-slate-100/50 outline-none text-[13px] text-slate-500 font-medium cursor-not-allowed" 
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-slate-500">Poste / Fonction *</label>
                    <input 
                      type="text" 
                      readOnly
                      value={profile?.poste || ''}
                      className="h-11 px-4 rounded-xl border border-slate-100 bg-slate-100/50 outline-none text-[13px] text-slate-500 font-medium cursor-not-allowed" 
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-slate-500">Date</label>
                    <input 
                      type="date" 
                      value={dateStr}
                      onChange={(e) => setDateStr(e.target.value)}
                      className="h-11 px-4 rounded-xl border border-slate-100 bg-slate-50/50 outline-none focus:border-slate-300 transition-all text-[13px]" 
                    />
                  </div>

                  <div className="flex flex-col gap-3">
                    <label className="text-[11px] font-semibold text-slate-500">Nombre de mois à prélever</label>
                    <div className="flex items-center gap-4">
                      {[3, 4, 5, 6].map((m) => (
                        <label 
                          key={m} 
                          className="flex items-center gap-2 cursor-pointer group"
                          onClick={() => setSelectedMonths(m)}
                        >
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                            selectedMonths === m ? 'bg-[#173F7A] border-[#173F7A]' : 'bg-white border-slate-300'
                          }`}>
                            {selectedMonths === m && <Check size={10} className="text-white" strokeWidth={4} />}
                          </div>
                          <span className="text-[12px] font-medium text-slate-600">{m}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Full Width Section */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-semibold text-slate-500">Plus de 6 mois justifier</label>
                <textarea 
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  className="min-h-[100px] p-4 rounded-xl border border-slate-100 bg-slate-50/50 outline-none focus:border-slate-300 transition-all text-[13px] resize-none" 
                />
              </div>

              {/* Modal Footer */}
              <div className="flex justify-between items-center mt-4">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="px-10 py-3 bg-slate-200 text-slate-900 text-[14px] font-bold rounded-lg hover:bg-slate-300 transition-all"
                >
                  Annuler
                </button>
                <button 
                  disabled={isLoading}
                  onClick={async () => {
                    const success = await submitLoan({
                      montantDevis: Number(montantDevis),
                      date: dateStr,
                      nbMois: selectedMonths || 0,
                      justification: justification
                    });
                    if (success) {
                      setIsModalOpen(false);
                      setViewState('list');
                    }
                  }}
                  className="px-10 py-3 bg-[#173F7A] text-white text-[14px] font-bold rounded-lg hover:opacity-90 transition-all disabled:opacity-50"
                >
                  {isLoading ? 'Chargement...' : 'Enregistrer'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile View Form (lg:hidden) */}
        <div className="lg:hidden fixed inset-0 z-[200] bg-white flex flex-col font-sans animate-in slide-in-from-right duration-300 overflow-hidden">
          <MobileHeader title="Demande prêt CASI" subtitle={user?.name || ''} />
          
          <div className="flex-1 p-6 pt-4 flex flex-col gap-4 overflow-y-auto">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="flex items-center gap-2 text-[14px] font-medium text-slate-600"
            >
              <ArrowLeft size={18} />
              Retour
            </button>

            <div className="flex flex-col items-center">
              <h2 className="text-[18px] font-bold text-slate-900 underline underline-offset-8">
                Demande prêt CASI
              </h2>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-slate-700">Montant du dévis</label>
                <input 
                  type="text" 
                  value={montantDevis}
                  onChange={(e) => setMontantDevis(e.target.value)}
                  className="w-full h-[44px] px-4 rounded-lg border border-slate-200 bg-white outline-none focus:border-[#173F7A] transition-all text-[14px]" 
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-slate-700">Date</label>
                <div className="relative">
                  <input 
                    type="date" 
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    className="w-full h-[44px] px-4 rounded-lg border border-slate-200 bg-white outline-none focus:border-[#173F7A] transition-all text-[14px] appearance-none" 
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-slate-700">Numéro de téléphone</label>
                <input 
                  type="text" 
                  readOnly
                  value={profile?.telephone || ''}
                  className="w-full h-[44px] px-4 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 outline-none text-[14px]" 
                />
              </div>

              <div className="flex flex-col gap-3">
                <label className="text-[13px] font-medium text-slate-700">Nombre de mois à prélever</label>
                <div className="flex items-center gap-6 pl-1">
                  {[3, 4, 5, 6].map((m) => (
                    <label 
                      key={m} 
                      className="flex items-center gap-2 cursor-pointer"
                      onClick={() => setSelectedMonths(m)}
                    >
                      <div className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${
                        selectedMonths === m ? 'bg-[#173F7A] border-[#173F7A]' : 'bg-white border-slate-300'
                      }`}>
                        {selectedMonths === m && <Check size={14} className="text-white" strokeWidth={3} />}
                      </div>
                      <span className="text-[14px] font-bold text-slate-900">{m}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-slate-700">Plus de 6 mois justifier</label>
                <textarea 
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  className="w-full h-[60px] p-3 rounded-lg border border-slate-200 bg-white outline-none focus:border-[#173F7A] transition-all text-[14px] resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-4 mt-4 mb-4">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="h-[44px] px-8 bg-slate-500 text-white text-[14px] font-bold rounded-lg shadow-sm active:scale-95 transition-all"
              >
                Annuler
              </button>
              <button 
                disabled={isLoading}
                onClick={async () => {
                  const success = await submitLoan({
                    montantDevis: Number(montantDevis),
                    date: dateStr,
                    nbMois: selectedMonths || 0,
                    justification: justification
                  });
                  if (success) {
                    setIsModalOpen(false);
                    setViewState('list');
                  }
                }}
                className="h-[44px] px-8 bg-[#173F7A] text-white text-[14px] font-bold rounded-lg shadow-sm active:scale-95 transition-all disabled:opacity-50"
              >
                {isLoading ? '...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      </>
    );
  };

  // View for category selection
  if (viewState === 'category-selection') {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans w-full animate-in fade-in duration-500">
        <CasiLoanModal />
        <MobileHeader title={selectedCategory} subtitle={user?.name || ''} />
        
        {/* Mobile Selection Content */}
        <div className="flex flex-col lg:hidden p-6 gap-6">
          <button 
            onClick={() => setViewState('list')}
            className="flex items-center gap-2 text-[14px] font-medium text-slate-900"
          >
            <ArrowLeft size={20} strokeWidth={2.5} />
            Retour
          </button>
          <div className="bg-white rounded-[20px] shadow-sm border border-slate-50 p-6 flex flex-col gap-6">
            <h2 className="text-[14px] font-bold text-slate-900 uppercase text-center border-b border-slate-50 pb-4">
              {selectedCategory}
            </h2>
            <div className="flex flex-col gap-3">
              {[
                "Demande de prêt casi",
                "Demande de modification de situation personnelle",
                "Demande de prêt interne",
                "Autorisation sur le retenue de salaire",
                "Demande de résiliation de contrat",
                "Demande de réintégration"
              ].map((option, idx) => (
                <button 
                  key={idx}
                  onClick={() => {
                    if (option === "Demande de prêt casi") setIsModalOpen(true);
                    else {
                      setToast("Ce module est en cours d'intégration...");
                      setTimeout(() => setToast(null), 3000);
                    }
                  }}
                  className="w-full bg-white border border-slate-100 rounded-lg p-4 text-left text-[13px] font-medium text-slate-800 hover:bg-slate-50 transition-all shadow-sm"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Desktop Selection Content (Unchanged) */}
        <div className="hidden lg:flex px-8 py-10 flex-col max-w-[1400px] mx-auto w-full">
          <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-10 min-h-[80vh] flex flex-col gap-10">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setViewState('list')}
                className="flex items-center gap-2 text-[14px] font-medium text-slate-900 hover:opacity-70 transition-opacity"
              >
                <ArrowLeft size={20} />
                Retour
              </button>
            </div>
            <div className="flex justify-center">
              <h1 className="text-[14px] font-bold text-slate-900 text-center uppercase tracking-tight">
                {selectedCategory}
              </h1>
            </div>
            <div className="flex flex-col gap-3 w-full">
              {[
                "Demande de prêt casi",
                "Demande de modification de situation personnelle",
                "Demande de prêt interne",
                "Autorisation sur le retenue de salaire",
                "Demande de résiliation de contrat",
                "Demande de réintégration"
              ].map((option, idx) => (
                <button 
                  key={idx}
                  onClick={() => {
                    if (option === "Demande de prêt casi") setIsModalOpen(true);
                    else {
                      setToast("Ce module est en cours d'intégration...");
                      setTimeout(() => setToast(null), 3000);
                    }
                  }}
                  className="w-full bg-white border border-slate-100 rounded-md p-5 text-left text-[13px] font-medium text-slate-800 hover:border-slate-200 hover:bg-slate-50 transition-all shadow-sm"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // View for Request Details
  if (viewState === 'details' && selectedRequest) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans w-full animate-in fade-in duration-500">
        <MobileHeader title={selectedRequest.type} subtitle={user?.name || ''} />
        
        {/* Mobile Details Content */}
        <div className="flex flex-col lg:hidden p-6 gap-6">
          <button 
            onClick={() => setViewState('list')}
            className="flex items-center gap-2 text-[14px] font-bold text-slate-900"
          >
            <ArrowLeft size={20} strokeWidth={2.5} />
            Retour
          </button>

          <div className="bg-white rounded-[20px] shadow-sm border border-slate-50 p-6 flex flex-col gap-6">
            <div className="flex justify-between items-center">
              <h1 className="text-[16px] font-bold text-slate-900 max-w-[70%]">
                {selectedRequest.type}
              </h1>
              <StatusBadge status={selectedRequest.status} />
            </div>

            {selectedRequest.status === 'Rejetée' ? (
              <div className="bg-red-50 border border-red-100 rounded-xl p-4 flex gap-3">
                <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
                <p className="text-[12px] text-red-600 font-medium leading-relaxed">
                  Votre demande a été rejetée. Veuillez consulter le motif dans l&apos;historique.
                </p>
              </div>
            ) : (
              <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 flex gap-3">
                <AlertTriangle size={18} className="text-orange-500 shrink-0 mt-0.5" />
                <p className="text-[12px] text-orange-600 font-medium leading-relaxed">
                  Traitement en cours par le service RH.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-4 pt-2">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Numéro</span>
                <p className="text-[14px] font-bold text-slate-900">{selectedRequest.n}</p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Catégorie</span>
                <p className="text-[14px] font-bold text-slate-900">{selectedRequest.category}</p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Date</span>
                <p className="text-[14px] font-bold text-slate-900">{selectedRequest.date}</p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Valeur / Montant</span>
                <p className="text-[14px] font-bold text-[#173F7A]">{selectedRequest.amount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Details Content (Unchanged) */}
        <div className="hidden lg:flex px-8 py-10 flex-col gap-8 max-w-[1400px] mx-auto w-full">
          <button 
            onClick={() => setViewState('list')}
            className="flex items-center gap-2 text-[14px] font-bold text-slate-900 hover:opacity-70 transition-opacity w-fit"
          >
            <ArrowLeft size={20} strokeWidth={2.5} />
            Retour
          </button>

          <div className="bg-white rounded-[12px] p-8 flex justify-between items-center shadow-sm border border-slate-50">
            <h1 className="text-[24px] font-bold text-slate-900">
              {selectedRequest.type} - {selectedRequest.n}
            </h1>
            <StatusBadge status={selectedRequest.status} />
          </div>

          {selectedRequest.status === 'Rejetée' ? (
            <div className="bg-[#FEE2E2] border border-[#FECACA] rounded-[12px] p-6 flex flex-col gap-2">
              <div className="flex gap-4">
                <div className="text-[#EF4444] mt-0.5">
                  <AlertTriangle size={20} strokeWidth={2.5} />
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-[14px] font-bold text-[#EF4444]">Demande refusée</p>
                  <p className="text-[13px] text-[#EF4444] opacity-90">
                    Votre demande a été rejetée par le gestionnaire. Veuillez consulter le motif ci-dessous.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#FFF4E5] border border-[#FFE7CC] rounded-[12px] p-6 flex gap-4">
              <div className="text-[#F97316] mt-0.5">
                <AlertTriangle size={20} strokeWidth={2.5} />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-[14px] font-bold text-[#F97316]">Traitement en cours</p>
                <p className="text-[13px] text-[#F97316] opacity-90">
                  Votre demande est actuellement en cours d&apos;examen. Vous serez notifié dès qu&apos;une décision sera prise.
                </p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-[12px] shadow-sm border border-slate-50 flex flex-col overflow-hidden">
            <div className="p-6 flex items-center gap-3 border-b border-slate-50">
              <Eye size={18} className="text-slate-400" strokeWidth={2.5} />
              <h3 className="text-[14px] font-bold text-slate-400 uppercase tracking-wider">Récapitulatif</h3>
            </div>
            <div className="p-8 grid grid-cols-2 gap-x-12 gap-y-8">
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-slate-400">Type de demande</span>
                <div className="bg-[#f8fafc] px-4 py-3 rounded-lg text-[14px] font-bold text-slate-900 border border-slate-100">
                  {selectedRequest.type}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-slate-400">Catégorie / Motif</span>
                <div className="bg-[#f8fafc] px-4 py-3 rounded-lg text-[14px] font-bold text-slate-900 border border-slate-100">
                  {selectedRequest.category}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-slate-400">Date d&apos;édition</span>
                <div className="bg-[#f8fafc] px-4 py-3 rounded-lg text-[14px] font-bold text-slate-900 border border-slate-100">
                  {selectedRequest.date}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-slate-400">Valeur / Montant</span>
                <div className="bg-[#f8fafc] px-4 py-3 rounded-lg text-[14px] font-bold text-slate-900 border border-slate-100">
                  {selectedRequest.amount}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[12px] shadow-sm border border-slate-50 flex flex-col overflow-hidden">
            <div className="p-6 flex items-center gap-3 border-b border-slate-50">
              <MoreHorizontal size={18} className="text-slate-400" strokeWidth={2.5} />
              <h3 className="text-[14px] font-bold text-slate-400 uppercase tracking-wider">Historique de traitement</h3>
            </div>
            <div className="p-8">
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-1 border-b border-slate-50 pb-4">
                  <p className="text-[14px] font-bold text-slate-900">Demande soumise via la plateforme</p>
                  <p className="text-[12px] font-medium text-slate-400">{selectedRequest.date} • Automatique</p>
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-[14px] font-bold text-slate-900">
                    {selectedRequest.status === 'Soumise' ? 'En attente de réception par le service RH' : 'Prise en compte par le service RH'}
                  </p>
                  <p className="text-[12px] font-medium text-slate-400">Statut actuel : {selectedRequest.status}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans w-full">
      
      {/* Mobile View (lg:hidden) */}
      <div className="flex flex-col lg:hidden w-full bg-[#F8FAFC]">
        <MobileHeader title="Mes demandes" subtitle={user?.name || ''} />

        <div className="p-6 flex flex-col gap-8">
          {/* Stats Section */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#DBEAFE] rounded-[10px] p-3 flex flex-col items-center gap-1 shadow-sm">
              <span className="text-[11px] font-bold text-[#3B82F6]">Soumises</span>
              <span className="text-[18px] font-black text-[#3B82F6]">{stats.soumises}</span>
            </div>
            <div className="bg-[#FFEDD5] rounded-[10px] p-3 flex flex-col items-center gap-1 shadow-sm">
              <span className="text-[11px] font-bold text-[#F97316] text-center">En traitement</span>
              <span className="text-[18px] font-black text-[#F97316]">{stats.traitement}</span>
            </div>
            <div className="bg-[#DCFCE7] rounded-[10px] p-3 flex flex-col items-center gap-1 shadow-sm">
              <span className="text-[11px] font-bold text-[#16A34A]">Validées</span>
              <span className="text-[18px] font-black text-[#16A34A]">{stats.validees}</span>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex justify-end">
            <div className="relative w-[260px]">
              <button 
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className={`w-full bg-[#173F7A] text-white h-[48px] flex items-center justify-between px-5 font-bold text-[16px] shadow-lg shadow-blue-900/10 active:scale-[0.98] transition-all ${
                  dropdownOpen ? 'rounded-t-[8px]' : 'rounded-[8px]'
                }`}
              >
                Faire une demande
                {dropdownOpen ? <ChevronDown size={16} strokeWidth={3} /> : <ChevronRight size={16} strokeWidth={3} />}
              </button>
              
              {dropdownOpen && (
                <div className="absolute top-full left-0 w-full bg-white shadow-[0_15px_30px_rgba(0,0,0,0.1)] rounded-b-[12px] z-50 border-x border-b border-slate-100 overflow-hidden animate-in slide-in-from-top-1 duration-200">
                  {[
                    "Demandes liés à la rémunération et aux avantages",
                    "Demandes Administratives et Statuaires",
                    "Demandes liés à la Santé et Sécuritées",
                    "Autres demandes"
                  ].map((opt, idx) => (
                    <button 
                      key={idx}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (opt.includes("rémunération")) {
                          setSelectedCategory("Demandes liés à la rémunération et aux avantages");
                          setViewState('category-selection');
                        } else {
                          setToast("Module en cours d'intégration...");
                          setTimeout(() => setToast(null), 3000);
                        }
                        setDropdownOpen(false);
                      }}
                      className="w-full px-5 py-4 text-left text-[12px] font-medium text-slate-700 hover:bg-slate-50 border-b border-slate-50 last:border-0 whitespace-nowrap truncate"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Requests Container */}
          <div className="bg-white rounded-[20px] shadow-sm border border-slate-50 py-6 flex flex-col gap-6">
            <div className="flex items-center justify-between px-6">
              <div className="flex items-center gap-2">
                <Menu size={16} className="text-slate-300" />
                <h2 className="text-[14px] font-bold text-slate-800">Toutes mes demandes</h2>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-1 items-end">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">année</span>
                  <div className="relative w-[80px]">
                    <select 
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-[32px] text-[11px] font-bold text-slate-700 outline-none appearance-none pr-7 transition-all hover:border-slate-300"
                    >
                      {[2025, 2024, 2023, 2022].map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={12} />
                  </div>
                </div>

                <div className="flex flex-col gap-1 items-end">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">statut</span>
                  <div className="relative w-[100px]">
                    <select 
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-[32px] text-[11px] font-bold text-slate-700 outline-none appearance-none pr-7 transition-all hover:border-slate-300"
                    >
                      {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={12} />
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile Cards List */}
            <div className="flex flex-col divide-y divide-slate-50 px-6">
              {isLoading ? (
                <div className="py-20 flex justify-center"><div className="w-8 h-8 border-4 border-[#173F7A] border-t-transparent rounded-full animate-spin"></div></div>
              ) : displayList.length === 0 ? (
                <p className="py-10 text-center text-[13px] text-slate-400 italic">Aucune demande trouvée</p>
              ) : (
                displayList.map((item) => (
                  <div 
                    key={item.id} 
                    onClick={() => { setSelectedRequest(item); setViewState('details'); }}
                    className="py-5 flex items-start justify-between group active:bg-slate-50 transition-colors"
                  >
                    <div className="flex flex-col gap-0.5 flex-1 pr-4">
                      <p className="text-[14px] font-bold text-slate-900 tracking-tight leading-tight">
                        {item.type} - {item.n}
                      </p>
                      <p className="text-[12px] font-medium text-slate-400">
                        {item.amount} · {item.category.length > 20 ? item.category.substring(0, 20) + '...' : item.category} · {item.date.split('/')[1] + '/' + item.date.split('/')[2]}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <StatusBadge status={item.status} />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Mobile Pagination */}
            <div className="flex items-center justify-center gap-4 pt-4">
              <button 
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="text-slate-400 disabled:opacity-20"
              ><ChevronLeft size={20} /></button>
              <span className="text-[13px] font-bold text-slate-900">Page {currentPage} sur {totalPages}</span>
              <button 
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="text-slate-400 disabled:opacity-20"
              ><ChevronRight size={20} /></button>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop View (lg:flex) */}
      <div className="hidden lg:flex flex-col gap-10 px-8 py-10 max-w-[1400px] mx-auto w-full">
        {/* Header Card */}
        <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-10 flex flex-col gap-8 relative">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[28px] font-bold text-slate-900 tracking-tight">Mes demandes</h1>
            <p className="text-[13px] font-medium text-slate-400 max-w-[600px]">
              Retrouver l&apos;ensemble des demandes administratives et financières que vous soumettrez à travers la plateforme.
            </p>
          </div>

          <div className="flex items-center gap-6 justify-end">
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium text-slate-900 ml-0.5">année</span>
              <div className="relative group">
                <select 
                  value={selectedYear}
                  onChange={(e) => { setSelectedYear(Number(e.target.value)); setCurrentPage(1); }}
                  className="bg-slate-50 border border-slate-200 rounded-md px-4 h-[34px] min-w-[100px] text-[12px] font-medium text-slate-700 pr-10 focus:outline-none cursor-pointer hover:border-slate-300 transition-colors appearance-none relative z-10"
                >
                  {[2025, 2024, 2023, 2022].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                  <ChevronDown size={14} className="text-slate-400" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium text-slate-900 ml-0.5">mois</span>
              <div className="relative group">
                <select 
                  value={selectedMonth}
                  onChange={(e) => { setSelectedMonth(e.target.value); setCurrentPage(1); }}
                  className="bg-slate-50 border border-slate-200 rounded-md px-4 h-[34px] min-w-[130px] text-[12px] font-medium text-slate-700 pr-10 focus:outline-none cursor-pointer hover:border-slate-300 transition-colors appearance-none relative z-10"
                >
                  {months.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                  <ChevronDown size={14} className="text-slate-400" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium text-slate-900 ml-0.5">par type</span>
              <div className="relative group">
                <select 
                  value={selectedType}
                  onChange={(e) => { setSelectedType(e.target.value); setCurrentPage(1); }}
                  className="bg-slate-50 border border-slate-200 rounded-md px-4 h-[34px] min-w-[150px] text-[12px] font-medium text-slate-700 pr-10 focus:outline-none cursor-pointer hover:border-slate-300 transition-colors appearance-none relative z-10"
                >
                  {types.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                  <ChevronDown size={14} className="text-slate-400" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium text-slate-900 ml-0.5">par statut</span>
              <div className="relative group">
                <select 
                  value={selectedStatus}
                  onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }}
                  className="bg-slate-50 border border-slate-200 rounded-md px-4 h-[34px] min-w-[120px] text-[12px] font-medium text-slate-700 pr-10 focus:outline-none cursor-pointer hover:border-slate-300 transition-colors appearance-none relative z-10"
                >
                  {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                  <ChevronDown size={14} className="text-slate-400" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 overflow-hidden flex flex-col">
          <div className="flex justify-between items-center p-8 border-b border-slate-50">
            <h2 className="text-[18px] font-bold text-slate-500 tracking-tight">Toutes mes demandes</h2>
            
            <div className="relative">
              <button 
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className={`flex items-center gap-3 px-6 py-3.5 bg-[#173F7A] text-white text-[14px] font-bold hover:bg-[#11274c] transition-all shadow-lg min-w-[280px] justify-between ${
                  dropdownOpen ? 'rounded-t-lg' : 'rounded-lg'
                }`}
              >
                Faire une nouvelle demande
                <ChevronDown size={18} className={`transition-transform duration-300 ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {dropdownOpen && (
                <div className="absolute top-full right-0 w-full bg-white shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-b-lg z-50 overflow-hidden animate-in slide-in-from-top-2 duration-200">
                  <div className="flex flex-col">
                    {[
                      "Demandes liés à la rémunération et aux avantages",
                      "Demandes Administratives et Statuaires",
                      "Demandes liés à la Santé et Sécuritées",
                      "Autres demandes"
                    ].map((option, idx) => (
                      <button 
                        key={idx}
                        onClick={() => {
                          if (option === "Demandes liés à la rémunération et aux avantages") {
                            setSelectedCategory(option);
                            setViewState('category-selection');
                            setDropdownOpen(false);
                          } else {
                            setToast("Ce module est en cours d'intégration...");
                            setTimeout(() => setToast(null), 3000);
                            setDropdownOpen(false);
                          }
                        }}
                        className="px-6 py-4 text-left text-[12px] font-medium text-slate-600 hover:bg-slate-50 border-b border-slate-100 last:border-0 transition-colors"
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#173F7A] text-white">
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap w-[100px]">N</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap">Type de demande</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap">Catégorie</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap">Date d&apos;édition</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap">Montant</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-tight text-center whitespace-nowrap">Statut</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-tight text-center whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-20 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 border-4 border-[#173F7A] border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-sm font-medium text-slate-400">Chargement de vos demandes...</span>
                      </div>
                    </td>
                  </tr>
                ) : displayList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-20 text-center text-slate-400 text-sm italic">
                      Aucune demande trouvée pour cette période.
                    </td>
                  </tr>
                ) : (
                  displayList.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-6 py-5">
                        <span className="text-[13px] font-medium text-slate-700 tracking-tight">{row.n}</span>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-[13px] font-medium text-slate-700 tracking-tight">{row.type}</span>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-[13px] font-medium text-slate-600 truncate max-w-[200px] block">
                          {row.category}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-[13px] font-medium text-slate-600">
                        {row.date}
                      </td>
                      <td className={`px-6 py-5 text-[13px] font-medium ${row.amountColor || 'text-slate-600'}`}>
                        {row.amount}
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex justify-center">
                          <StatusBadge status={row.status} />
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center justify-center relative group/action">
                          <button className="p-2 text-slate-400 hover:text-[#173F7A] transition-colors">
                            <MoreHorizontal size={20} />
                          </button>
                          <div className="hidden group-hover/action:flex absolute top-full right-0 bg-white shadow-xl border border-slate-100 rounded-lg py-2 z-50 min-w-[140px] flex-col animate-in fade-in slide-in-from-top-2 duration-200">
                            <button 
                              onClick={() => {
                                setSelectedRequest(row);
                                setViewState('details');
                              }}
                              className="px-4 py-2 flex items-center gap-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                            >
                              <Eye size={16} className="text-[#173F7A]" />
                              Consulter
                            </button>
                            <button className="px-4 py-2 flex items-center gap-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                              <XCircle size={16} className="text-red-500" />
                              Annuler
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination (Desktop) */}
        <div className="flex items-center justify-center gap-2 mt-4">
          <button 
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            className="p-2 text-slate-400 hover:text-[#173F7A] transition-colors disabled:opacity-30"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button 
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`w-9 h-9 rounded-full text-[13px] font-bold transition-all ${
                page === currentPage 
                ? 'bg-[#173F7A] text-white shadow-md' 
                : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {page}
            </button>
          ))}
          <button 
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            className="p-2 text-slate-400 hover:text-[#173F7A] transition-colors disabled:opacity-30"
          >
            <ChevronRight size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[200] bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-300 w-max max-w-[90vw]">
          <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse shrink-0"></div>
          <span className="text-[14px] font-bold tracking-tight whitespace-nowrap overflow-hidden text-ellipsis">{toast}</span>
        </div>
      )}
    </div>
  );
}
