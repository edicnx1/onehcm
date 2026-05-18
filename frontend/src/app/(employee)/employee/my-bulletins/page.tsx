/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React from 'react';
import { MobileHeader } from '@/components/shared/MobileHeader';
import { 
  Eye, 
  Loader2,
  Download,
  ChevronLeft,
  ChevronRight,
  FileText,
  File,
  ChevronDown,
  X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { getPortailAgentMesBulletins } from '@/domains/shared/api/generated/employee/portail-agent-mes-bulletins/portail-agent-mes-bulletins';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { BulletinFilters } from '@/domains/employee/my-bulletins/components/BulletinFilters';

// Reusable Status Badge Component
const StatusBadge = ({ status }: { status: string }) => {
  const getStyles = () => {
    switch (status) {
      case 'Validé RH':
        return 'bg-[#28A7454D] text-[#28A745] border-[#28A7454D]';
      case 'Nouvelle':
        return 'bg-[#007BFF1A] text-[#007BFF] border-[#007BFF33]';
      case 'En attente':
        return 'bg-[#FFC1071A] text-[#FFC107] border-[#FFC10733]';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className={`px-3 py-1 rounded-full border text-[11px] font-medium flex items-center justify-center gap-1.5 w-fit mx-auto ${getStyles()}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
      {status}
    </div>
  );
};

interface Bulletin {
  payslipId: number;
  employeeId?: number;
  matricule?: string;
  fullName?: string;
  periodId?: number;
  periodLabel?: string;
  payDate?: string;
  totalBrut?: number;
  netImposable?: number;
  netAPayer?: number;
  status?: string;
  hasDocument?: boolean;
  createdAt?: string;
}

export default function MyBulletinsPage() {
  const { user, logout, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [selectedBulletinDetails, setSelectedBulletinDetails] = React.useState<any | null>(null);
  const [isModalLoading, setIsModalLoading] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [bulletinList, setBulletinList] = React.useState<Bulletin[]>([]);
  const [downloadTriggerActive, setDownloadTriggerActive] = React.useState<boolean>(false);

  const today = new Date();
  const months = React.useMemo(() => ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'], []);
  const currentMonthName = months[today.getMonth()];
  const currentYear = today.getFullYear();

  // Filters & Pagination State
  const [selectedMonth, setSelectedMonth] = React.useState(currentMonthName);
  const [selectedYear, setSelectedYear] = React.useState(currentYear);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [showHighlightCard, setShowHighlightCard] = React.useState(true);
  const itemsPerPage = 5;

  const fetchData = React.useCallback(async () => {
    if (!isAuthenticated || !user?.id) return;
    try {
      setLoading(true);
      const api = getPortailAgentMesBulletins(axiosInstance);
      const response = await api.getV1EmployeesIdPayslips(Number(user.id));
      const data = response.data as unknown;
      
      let list: Bulletin[] = [];
      if (Array.isArray(data)) {
        list = data;
      } else if (data && typeof data === 'object') {
        const d = data as { items?: Bulletin[]; data?: Bulletin[]; payslips?: Bulletin[] };
        list = d.items || d.data || d.payslips || [];
      }
      
      setBulletinList(list);
      console.log("[MyBulletinsPage] Data list loaded:", list);
    } catch (error: unknown) {
      console.error('Error fetching bulletins:', error);
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response?: { status?: number } };
        if (axiosError.response?.status === 401) {
          logout();
          router.push('/login');
        }
      }
    } finally {
      setLoading(false);
    }
  }, [user?.id, logout, router, isAuthenticated]);

  const handleDownloadPDF = React.useCallback(() => {
    const element = document.getElementById('printed-payslip-emp');
    if (!element) return;
    
    setIsModalLoading(true);
    
    // Helper function to load script dynamically
    const loadScript = (src: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        if ((window as any).html2pdf) {
          resolve();
          return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Failed to load script ${src}`));
        document.head.appendChild(script);
      });
    };

    loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js')
      .then(() => {
        const html2pdf = (window as any).html2pdf;
        const opt = {
          margin:       [4, 4, 4, 4],
          filename:     `bulletin_paie_${selectedBulletinDetails?.header?.payslipId || 'seeg'}.pdf`,
          image:        { type: 'jpeg', quality: 0.98 },
          html2canvas:  { 
            scale: 2, 
            useCORS: true, 
            logging: false,
            letterRendering: true,
            allowTaint: true
          },
          jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        return html2pdf().from(element).set(opt).save();
      })
      .catch((err) => {
        console.error("Error generating PDF with html2pdf:", err);
        // Fallback to print if loading fails
        window.print();
      })
      .finally(() => {
        setIsModalLoading(false);
      });
  }, [selectedBulletinDetails]);

  const handleDownloadPDFDirect = async (bulletin: Bulletin) => {
    const id = bulletin.payslipId;
    if (!id) return;
    try {
      setIsModalLoading(true);
      setDownloadTriggerActive(true);
      const response = await axiosInstance.get(`/v1/payslips/${id}`);
      setSelectedBulletinDetails(response.data);
    } catch (error) {
      console.error("[MyBulletinsPage] Error fetching details for download:", error);
      alert("Erreur lors de la récupération des détails.");
      setDownloadTriggerActive(false);
      setIsModalLoading(false);
    }
  };

  React.useEffect(() => {
    if (selectedBulletinDetails && downloadTriggerActive) {
      setDownloadTriggerActive(false);
      // Wait for DOM to render the modal element
      setTimeout(() => {
        handleDownloadPDF();
      }, 250);
    }
  }, [selectedBulletinDetails, downloadTriggerActive, handleDownloadPDF]);

  const handleViewBulletinDetails = async (bulletin: Bulletin) => {
    const id = bulletin.payslipId;
    if (!id) return;
    try {
      setIsModalLoading(true);
      const response = await axiosInstance.get(`/v1/payslips/${id}`);
      setSelectedBulletinDetails(response.data);
    } catch (error) {
      console.error("[MyBulletinsPage] Error fetching payslip details:", error);
      alert("Erreur lors de la récupération des détails du bulletin.");
    } finally {
      setIsModalLoading(false);
    }
  };

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);


  const filteredBulletins = React.useMemo(() => {
    return bulletinList.filter(b => {
      if (b.periodLabel) {
        // Simple year check in the label string (e.g. "Octobre 2026")
        return b.periodLabel.includes(selectedYear.toString());
      }
      if (b.createdAt) {
        const date = new Date(b.createdAt);
        return date.getFullYear() === selectedYear;
      }
      return true;
    });
  }, [bulletinList, selectedYear]);

  // Reset pagination when filter changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedYear]);

  const totalPages = Math.ceil(filteredBulletins.length / itemsPerPage) || 1;
  const paginatedBulletins = React.useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredBulletins.slice(start, start + itemsPerPage);
  }, [filteredBulletins, currentPage, itemsPerPage]);

  // Logic to determine if the highlight card should be visible
  const shouldShowNewBulletinCard = React.useMemo(() => {
    if (!showHighlightCard || bulletinList.length === 0) return false;
    const latest = bulletinList[0];
    
    // For now, if it's the first in list and within current year, show it
    if (latest.periodLabel && latest.periodLabel.includes(new Date().getFullYear().toString())) {
      return true;
    }
    
    if (!latest.createdAt) return true;
    const latestDate = new Date(latest.createdAt);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    return latestDate > thirtyDaysAgo;
  }, [showHighlightCard, bulletinList]);

  const getDynamicPayslipDetails = (apiData: any) => {
    if (!apiData) return null;
    
    let gross = apiData.header?.totalBrut || 0;
    let net = apiData.header?.netAPayer || 0;
    let netImposable = apiData.header?.netImposable || 0;
    
    let cnss = 0;
    let cnamgs = 0;
    let tcs = 0;
    let irpp = 0;
    
    let baseValue = gross;
    let primeAnciennete = 0;
    let primeAssiduite = 0;
    
    let logement = 0;
    let transport = 0;
    
    const rubriquesList: any[] = [];
    
    if (Array.isArray(apiData.sections)) {
      apiData.sections.forEach((sec: any) => {
        if (sec.section === 'GAIN_IMP') {
          sec.lines?.forEach((line: any) => {
            const isTransport = line.rubriqueCode?.includes('TRANS') || line.rubriqueLabel?.toLowerCase().includes('transport');
            const isLogement = line.rubriqueCode?.includes('LOG') || line.rubriqueLabel?.toLowerCase().includes('logement');
            const isBase = line.rubriqueCode === 'SAL_DU_MOI' || line.rubriqueLabel?.toLowerCase().includes('base') || line.rubriqueLabel?.toLowerCase().includes('mensuel');
            
            if (isTransport) {
              transport = line.amount || 0;
            } else if (isLogement) {
              logement = line.amount || 0;
            } else if (isBase) {
              baseValue = line.amount || 0;
            }
            
            if (line.rubriqueLabel?.toLowerCase().includes('ancienneté') || line.rubriqueCode?.includes('ANC')) {
              primeAnciennete = line.amount || 0;
            }
            if (line.rubriqueLabel?.toLowerCase().includes('assiduité') || line.rubriqueCode?.includes('ASS')) {
              primeAssiduite = line.amount || 0;
            }
            
            rubriquesList.push({
              code: line.rubriqueCode || '',
              label: line.rubriqueLabel || '',
              base: line.base ? new Intl.NumberFormat('fr-FR').format(line.base) : '—',
              rate: line.rate ? line.rate.toString() : '—',
              gains: line.amount ? new Intl.NumberFormat('fr-FR').format(line.amount) : '—',
              retenues: '—'
            });
          });
        } else if (sec.section === 'COT_SAL' || sec.section === 'IRPP') {
          sec.lines?.forEach((line: any) => {
            if (line.rubriqueCode === 'CNSS' || line.rubriqueCode?.includes('CNSS')) {
              cnss = line.amount || 0;
            } else if (line.rubriqueCode === 'CNAMGS' || line.rubriqueCode?.includes('CNAMGS')) {
              cnamgs = line.amount || 0;
            } else if (line.rubriqueCode === 'TCS' || line.rubriqueCode?.includes('TCS')) {
              tcs = line.amount || 0;
            } else if (line.rubriqueCode === 'ISR' || line.rubriqueCode === 'IRPP' || line.rubriqueCode?.includes('IRPP') || line.rubriqueCode?.includes('ISR')) {
              irpp = line.amount || 0;
            }
            
            rubriquesList.push({
              code: line.rubriqueCode || '',
              label: line.rubriqueLabel || '',
              base: line.base ? new Intl.NumberFormat('fr-FR').format(line.base) : '—',
              rate: line.rate ? line.rate.toString() : '—',
              gains: '—',
              retenues: line.amount ? new Intl.NumberFormat('fr-FR').format(line.amount) : '—'
            });
          });
        }
      });
    }
    
    return {
      base: baseValue,
      primeAnciennete,
      primeAssiduite,
      gross,
      cnss,
      cnamgs,
      tcs,
      irpp,
      net,
      netImposable,
      logement,
      transport,
      rubriques: rubriquesList
    };
  };

  return (
    <div className="min-h-screen bg-[#f1f3f6] font-sans w-full flex flex-col">
      
      {/* ── MOBILE VIEW ─────────────────────────────────────────────────── */}
      <div className="md:hidden flex flex-col pb-8">
        {/* Header */}
        <MobileHeader title="Bulletins de paie" subtitle={user?.name || ''} />

        <div className="p-4 flex flex-col gap-4">
          {/* Highlight Card */}
          {shouldShowNewBulletinCard && (
            <div className="bg-[#D9E9FF] border border-[#B8D1FF] rounded-[12px] p-5 flex flex-col gap-4 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500 relative">
              {/* Dismiss Button */}
              <button 
                onClick={() => setShowHighlightCard(false)}
                className="absolute top-3 right-3 text-[#4B73B1] hover:text-[#173F7A] transition-colors p-1"
              >
                <X size={16} strokeWidth={2.5} />
              </button>

              <div className="flex justify-between items-start pr-6">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center text-[#3B82F6] shadow-sm border border-blue-100">
                    <File size={18} />
                  </div>
                  <div className="flex flex-col">
                    <p className="text-[14px] font-bold text-[#173F7A] leading-tight tracking-tight">Nouveau bulletin disponible</p>
                    <p className="text-[13px] font-medium text-[#4B73B1] tracking-tight">
                      {bulletinList[0]?.periodLabel || '—'} · N° {bulletinList[0]?.payslipId || '994834'} · Net : {bulletinList[0]?.netAPayer?.toLocaleString() || '277 330'} F
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-[#4B73B1]">Aujourd&apos;hui</span>
              </div>
              
              <div className="flex gap-4 mt-1">
                <button 
                  onClick={() => handleViewBulletinDetails(bulletinList[0])}
                  className="flex-1 bg-white border border-[#173F7A] py-2.5 rounded-lg text-[15px] font-bold text-[#173F7A] flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
                >
                  <Eye size={18} />
                  Consulter
                </button>
                <button 
                  onClick={() => handleViewBulletinDetails(bulletinList[0])}
                  className="flex-1 bg-white border border-[#173F7A] py-2.5 rounded-lg text-[15px] font-bold text-[#173F7A] flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
                >
                  <Download size={18} />
                  PDF
                </button>
              </div>
            </div>
          )}

          {/* List Section */}
          <div className="bg-white rounded-[24px] shadow-sm p-6 flex flex-col gap-6">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-1 h-3 bg-slate-200 rounded-full" />
                <span className="text-[13px] font-bold text-slate-700 tracking-tight">{filteredBulletins.length} bulletins</span>
              </div>
              <div className="flex flex-col gap-1 items-end">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">par année</span>
                <div className="relative">
                  <select 
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="bg-[#f1f5f9] border-none rounded-lg px-4 py-1 text-[11px] font-bold text-slate-700 focus:outline-none appearance-none min-w-[80px]"
                  >
                    {[2025, 2024, 2023, 2022].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              {loading ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-8 h-8 text-[#173F7A] animate-spin" />
                  <span className="text-[12px] font-bold text-slate-400">Chargement...</span>
                </div>
              ) : paginatedBulletins.length === 0 ? (
                <div className="py-20 text-center flex flex-col items-center gap-3">
                  <FileText className="text-slate-200" size={40} />
                  <p className="text-[13px] font-medium text-slate-400 italic">Aucun bulletin trouvé</p>
                </div>
              ) : (
                paginatedBulletins.map((item, i) => (
                  <div key={item.payslipId || i} className="flex items-center justify-between py-5 border-b border-slate-50 last:border-0 group">
                    <div className="flex flex-col gap-0.5">
                      <p className="text-[14px] font-bold text-slate-900 tracking-tight capitalize">
                        {item.periodLabel || '—'}
                      </p>
                      <p className="text-[12px] font-medium text-slate-400">
                        N° {item.payslipId || '994834'} · {item.netAPayer?.toLocaleString() || '227 330'} F
                      </p>
                    </div>
                    <div className="flex gap-4">
                      <button 
                        onClick={() => handleViewBulletinDetails(item)}
                        className="text-[#3B82F6] hover:opacity-70 transition-colors"
                      >
                        <Eye size={18} strokeWidth={2.5} />
                      </button>
                      <button 
                        onClick={() => handleViewBulletinDetails(item)}
                        className="text-[#3B82F6] hover:opacity-70 transition-colors"
                      >
                        <Download size={18} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Mobile Pagination */}
          {!loading && filteredBulletins.length > itemsPerPage && (
            <div className="flex justify-center items-center gap-3 mt-4">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-30"
              >
                <ChevronLeft size={20} strokeWidth={2.5} />
              </button>
              <div className="flex items-center gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button 
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold transition-all shadow-sm",
                      currentPage === page 
                        ? "bg-[#173F7A] text-white" 
                        : "bg-slate-200 text-slate-500 hover:bg-slate-300"
                    )}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-30"
              >
                <ChevronRight size={20} strokeWidth={2.5} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── DESKTOP VIEW ────────────────────────────────────────────────── */}
      <div className="hidden md:flex flex-col px-12 py-10 gap-10 max-w-full w-full">
        {/* Header Card */}
        <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-10 flex flex-col gap-8 relative">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[28px] font-bold text-slate-900 tracking-tight">Bulletins de paie</h1>
            <p className="text-[13px] font-medium text-slate-400">
              Retrouver ici l&apos;ensemble de vos bulletins de salaire mensuels émis par la SEEG.
            </p>
          </div>

          <div className="flex items-center gap-6 justify-end">
            <BulletinFilters 
              selectedMonth={selectedMonth}
              onMonthChange={setSelectedMonth}
              selectedYear={selectedYear}
              onYearChange={setSelectedYear}
              months={months}
            />
          </div>
        </div>

        {/* Table Section */}
        <div className="flex flex-col gap-4">
          <h2 className="text-[18px] font-bold text-slate-500 px-2 tracking-tight">Tous mes bulletins</h2>

          <div className="bg-white rounded-lg shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#173F7A] text-white">
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap">N° Bulletin</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap">Période</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap">Date d&apos;édition</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap">Salaire brut</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap">Net à payer</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight whitespace-nowrap">Net fiscale</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight text-center whitespace-nowrap">Statut</th>
                    <th className="px-6 py-4 text-[12px] font-semibold tracking-tight text-center whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-20 text-center">
                        <Loader2 className="w-8 h-8 text-[#173F7A] animate-spin mx-auto" />
                      </td>
                    </tr>
                  ) : filteredBulletins.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-20 text-center text-slate-400 text-sm italic">
                        Aucun bulletin trouvé.
                      </td>
                    </tr>
                  ) : (
                    filteredBulletins.map((row, index) => (
                      <tr key={(row.payslipId || index)} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-[13px] font-medium text-slate-700">{row.payslipId}</td>
                        <td className="px-6 py-4 text-[13px] font-medium text-slate-600 capitalize">
                          {row.periodLabel || '—'}
                        </td>
                        <td className="px-6 py-4 text-[13px] font-medium text-slate-600">
                          {row.payDate && row.payDate !== "0001-01-01" ? format(new Date(row.payDate), 'dd/MM/yyyy') : (row.createdAt ? format(new Date(row.createdAt), 'dd/MM/yyyy') : '—')}
                        </td>
                        <td className="px-6 py-4 text-[13px] font-medium text-slate-700">{row.totalBrut?.toLocaleString() || '—'} F</td>
                        <td className="px-6 py-4 text-[13px] font-medium text-slate-700">{row.netAPayer?.toLocaleString() || '—'} F</td>
                        <td className="px-6 py-4 text-[13px] font-medium text-[#28A745]">{row.netImposable?.toLocaleString() || '—'} F</td>
                        <td className="px-6 py-4"><StatusBadge status={row.status || 'Validé'} /></td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => handleViewBulletinDetails(row)} className="p-2 text-[#173F7A] hover:opacity-70"><Eye size={18} /></button>
                            <button onClick={() => handleDownloadPDFDirect(row)} className="p-2 text-[#173F7A] hover:opacity-70" title="Télécharger en PDF"><Download size={18} /></button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Loader Overlay for API fetching */}
      {isModalLoading && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900/90 text-white rounded-2xl p-6 flex flex-col items-center gap-3 shadow-2xl border border-slate-800">
            <Loader2 className="w-10 h-10 text-[#28A745] animate-spin" />
            <span className="text-[13px] font-bold tracking-tight">Récupération du bulletin...</span>
          </div>
        </div>
      )}

      {/* Glassmorphic Modal overlay for SEEG Bulletin details */}
      {selectedBulletinDetails && (() => {
        const val = getDynamicPayslipDetails(selectedBulletinDetails);
        if (!val) return null;
        
        // Dynamic formatting of stacked details
        const header = selectedBulletinDetails.header || {};
        const employeeMatricule = header.matricule || 'FAT32';
        const employeeName = header.fullName || user?.name || 'EYA\'A Kevin';
        const period = header.periodLabel || 'Mars 2029';
        const rawPayDate = header.payDate || '2025-11-25';
        const payDateStr = rawPayDate && rawPayDate !== "0001-01-01" ? format(new Date(rawPayDate), 'dd/MM/yyyy') : '25/11/2025';
        const editDateStr = format(new Date(), 'dd/MM/yyyy');
        
        return (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
            <style>{`
              @media print {
                @page {
                  size: A4;
                  margin: 0;
                }
                body * {
                  visibility: hidden !important;
                }
                #printed-payslip-emp, #printed-payslip-emp * {
                  visibility: visible !important;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                #printed-payslip-emp {
                  position: absolute !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  border: none !important;
                  box-shadow: none !important;
                  padding: 0 !important;
                  margin: 0 !important;
                }
              }
              .payslip-container {
                font-family: 'Courier New', Courier, monospace, Arial, sans-serif;
                width: 210mm;
                min-height: 297mm;
                background: white;
                border: none;
                padding: 30px 25px;
                box-sizing: border-box;
                position: relative;
                z-index: 1;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              .payslip-container::before {
                content: "";
                position: absolute;
                top: 55%;
                left: 50%;
                transform: translate(-50%, -50%);
                width: 380px;
                height: 380px;
                background-image: url('/assets/images/logo/logo-seeg.png');
                background-size: contain;
                background-repeat: no-repeat;
                background-position: center;
                opacity: 0.05;
                pointer-events: none;
                z-index: -1;
              }
              .payslip-table th, .payslip-table td {
                border: 1px solid #000000 !important;
                padding: 4px 6px !important;
                font-size: 11px !important;
                text-align: left;
                color: #000000 !important;
              }
              .payslip-table td.border-y-0 {
                border-top: none !important;
                border-bottom: none !important;
              }
              .payslip-table th {
                background-color: #ffffff !important;
                font-weight: bold !important;
              }
              .payslip-header-box {
                border: 2px solid #000000;
                padding: 8px 18px;
                font-weight: bold;
                font-size: 18px;
                text-align: center;
                letter-spacing: 1px;
              }
              .rubriques-table {
                border: 1px solid #000000 !important;
              }
              .rubriques-table th {
                border: 1px solid #000000 !important;
                background-color: #ffffff !important;
                font-weight: bold !important;
              }
              .rubriques-table td {
                border-top: none !important;
                border-bottom: none !important;
                border-left: 1px solid #000000 !important;
                border-right: 1px solid #000000 !important;
                padding: 4px 6px !important;
                font-size: 11px !important;
                color: #000000 !important;
              }
              
              .bottom-grid-table {
                border: 1px solid #000000 !important;
                border-collapse: collapse !important;
                width: 100% !important;
              }
              .bottom-grid-table th, .bottom-grid-table td {
                border: 1px solid #000000 !important;
                padding: 3px 5px !important;
                font-size: 10px !important;
                text-align: center;
                color: #000000 !important;
                background-color: #ffffff !important;
              }
              .bottom-grid-table th {
                font-weight: bold !important;
              }
              .vertical-text-cell {
                writing-mode: vertical-rl;
                transform: rotate(180deg);
                text-align: center;
                font-weight: bold;
                font-size: 11px !important;
                width: 25px;
                padding: 2px 4px !important;
                border: 1px solid #000000 !important;
                background-color: #ffffff !important;
              }
              
              .middle-detail-table th, .middle-detail-table td {
                font-weight: normal !important;
              }
            `}</style>

            <div className="bg-[#1E293B] w-full max-w-[900px] h-[95vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 text-white">
              {/* Modal Header */}
              <div className="flex justify-between items-center px-6 py-4 bg-slate-900 border-b border-slate-800 text-white select-none">
                <div className="flex flex-col">
                  <span className="text-[16px] font-bold tracking-tight">Visualisation du bulletin</span>
                  <span className="text-[12px] font-medium text-slate-400">Aperçu officiel du bulletin SEEG pour {employeeName} ({period})</span>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => handleDownloadPDF()}
                    className="flex items-center gap-2 px-5 py-2.5 bg-[#28A745] hover:bg-[#218838] text-white rounded-lg text-[13px] font-bold transition-all shadow-md active:scale-95"
                  >
                    <Download size={16} strokeWidth={2.5} />
                    Télécharger
                  </button>
                  <button 
                    onClick={() => setSelectedBulletinDetails(null)}
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* Scrollable Payslip Container */}
              <div className="flex-1 overflow-y-auto p-8 flex justify-center bg-slate-950/40">
                <div 
                  id="printed-payslip-emp" 
                  className="payslip-container shadow-2xl h-fit text-black bg-white rounded-sm"
                >
                  {/* Header */}
                  <div className="flex flex-col pb-0 mb-0 pt-3">
                    <div className="flex justify-between items-start mb-1 pl-1 pr-4">
                      <div className="flex gap-3 items-start">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/assets/images/logo/logo-seeg.png" className="w-[65px] h-auto object-contain" alt="SEEG Logo" />
                        <div className="text-[8px] leading-[1.2] text-black font-semibold">
                          <span className="font-bold text-[9px]">SEEG</span><br />
                          Société d&apos;Énergie et d&apos;Eau du Gabon<br />
                          BP 2187 Libreville — GABON<br />
                          R.C. Libreville 098485-K · Siret: 098485-K
                        </div>
                      </div>

                      <div className="flex flex-col items-center -mt-2 translate-x-20">
                        <span className="text-[11px] font-bold font-mono text-black">N° Ordre : {header.payslipId ? (header.payslipId % 1000) : 25}</span>
                        <div className="payslip-header-box bg-white text-black mt-1 font-sans">
                          BULLETIN DE PAIE
                        </div>
                      </div>
                      
                      <div className="text-[20px] font-black text-black font-mono pt-3">
                        N° {header.payslipId || 493095}
                      </div>
                    </div>
                  </div>

                  {/* Conteneur groupé pour éliminer l'espace flex space-between et coller les éléments */}
                  <div className="w-full flex flex-col flex-1 justify-start mt-8">
                    {/* Informations Employeur / Employé / Détail (Intitulé en haut, Valeur en bas, Collé, Agrandis) */}
                    <div className="w-full flex justify-between items-center bg-white text-black py-0 px-1 font-mono mb-0 text-center">
                      <div className="flex flex-col items-center">
                        <span className="font-sans text-[11px] font-bold text-slate-500">Collège</span>
                        <span className="font-black text-black text-[13px] mt-0.5">Execution</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="font-sans text-[11px] font-bold text-slate-500">Unité/Serv.</span>
                        <span className="font-black text-black text-[13px] mt-0.5">AP/ DRCS</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="font-sans text-[11px] font-bold text-slate-500">Mois de paie</span>
                        <span className="font-black text-black text-[13px] mt-0.5">{payDateStr}</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="font-sans text-[11px] font-bold text-slate-500">Date édition</span>
                        <span className="font-black text-black text-[13px] mt-0.5">{editDateStr}</span>
                      </div>
                    </div>

                    {/* Tableau Global Unique (Perfect Collage) */}
                    <table className="w-full payslip-table border-collapse bg-white mt-3" style={{ tableLayout: 'fixed' }}>
                      <tbody>
                        {/* -------------------- SECTION 1: MATRICULE, EMPLOI, NOM -------------------- */}
                        <tr className="bg-white text-[10px] font-bold text-black text-left">
                          <td colSpan={72} className="font-bold bg-slate-50/50">Matricule</td>
                          <td colSpan={108} className="font-bold bg-slate-50/50">Emploi</td>
                          <td colSpan={180} className="font-bold bg-slate-50/50">Nom et Prénoms</td>
                        </tr>
                        <tr className="bg-white text-[11px] font-mono">
                          <td colSpan={72} className="font-bold">{employeeMatricule}</td>
                          <td colSpan={108}>Agent d&apos;Exécution</td>
                          <td colSpan={180} className="font-bold uppercase">{employeeName}</td>
                        </tr>

                        {/* -------------------- SECTION 2: MIDDLE DETAIL TABLE (Normal Font Weight) -------------------- */}
                        <tr className="text-[9.5px] text-center middle-detail-table bg-slate-50/50 font-normal">
                          <td colSpan={45} className="font-normal text-center">Date de naissance</td>
                          <td colSpan={45} className="font-normal text-center">Date d&apos;embauche</td>
                          <td colSpan={45} className="font-normal text-center">Catégorie Echelon</td>
                          <td colSpan={45} className="font-normal text-center leading-tight">N° CNSS<br />N° CNAMGS</td>
                          <td colSpan={45} className="font-normal text-center leading-tight">Sexe<br />Sit-familiale</td>
                          <td colSpan={45} className="font-normal text-center">Nombre de parts fiscales</td>
                          <td colSpan={45} className="font-normal text-center">Horaire de référence</td>
                          <td colSpan={45} className="font-normal text-center">Paiement</td>
                        </tr>
                        <tr className="font-mono text-[10.5px] text-center middle-detail-table font-normal">
                          <td colSpan={45}>12/04/1988</td>
                          <td colSpan={45}>02/08/2010</td>
                          <td colSpan={45}>D &nbsp;&nbsp; 2</td>
                          <td colSpan={45} className="leading-tight">
                            001-1055147-0<br />
                            360-766-992-6
                          </td>
                          <td colSpan={45}>M &nbsp;&nbsp; C</td>
                          <td colSpan={45}>2.50</td>
                          <td colSpan={45}>173.33</td>
                          <td colSpan={45}>Virement</td>
                        </tr>

                        {/* -------------------- SECTION 3: RUBRIQUES TABLE -------------------- */}
                        <tr className="bg-slate-50/50 text-[11px] font-bold text-black border-y border-black">
                          <td colSpan={180} className="text-left font-bold">Libellé de la rubrique</td>
                          <td colSpan={44} className="text-right font-bold">Base/Nbre</td>
                          <td colSpan={36} className="text-right font-bold">Taux</td>
                          <td colSpan={50} className="text-right font-bold">Gains</td>
                          <td colSpan={50} className="text-right font-bold">Retenues</td>
                        </tr>

                        {/* Salaire de base dynamic mapping */}
                        {val.rubriques.map((rub: any, idx: number) => (
                          <tr key={idx} className="text-[11px]">
                            <td colSpan={180} className="text-left border-y-0">{rub.label || '—'}</td>
                            <td colSpan={44} className="text-right font-mono border-y-0">{rub.base || '—'}</td>
                            <td colSpan={36} className="text-right font-mono border-y-0">{rub.rate || '—'}</td>
                            <td colSpan={50} className="text-right font-mono border-y-0">{rub.gains || '—'}</td>
                            <td colSpan={50} className="text-right font-mono border-y-0">{rub.retenues || '—'}</td>
                          </tr>
                        ))}

                        {/* NET DU MOIS */}
                        <tr className="text-[11px] font-bold">
                          <td colSpan={180} className="font-bold border-y-0">NET DU MOIS</td>
                          <td colSpan={44} className="text-right font-mono border-y-0">—</td>
                          <td colSpan={36} className="text-right font-mono border-y-0">—</td>
                          <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.net))}</td>
                          <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                        </tr>
                        {/* NET A PAYER */}
                        <tr className="text-[11px] font-bold">
                          <td colSpan={180} className="font-bold border-t border-y-0">NET A PAYER</td>
                          <td colSpan={44} className="text-right font-mono border-t border-y-0">—</td>
                          <td colSpan={36} className="text-right font-mono border-t border-y-0">—</td>
                          <td colSpan={50} className="text-right font-bold font-mono border-t border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.net))}</td>
                          <td colSpan={50} className="text-right font-mono border-t border-y-0">—</td>
                        </tr>

                        {/* Blank Typewriter Spacer Rows */}
                        {Array.from({ length: Math.max(0, 10 - val.rubriques.length) }).map((_, idx) => (
                          <tr key={`blank-${idx}`} className="h-[20px]">
                            <td colSpan={180} className="border-y-0">&nbsp;</td>
                            <td colSpan={44} className="border-y-0">&nbsp;</td>
                            <td colSpan={36} className="border-y-0">&nbsp;</td>
                            <td colSpan={50} className="border-y-0">&nbsp;</td>
                            <td colSpan={50} className="border-y-0">&nbsp;</td>
                          </tr>
                        ))}

                        {/* Final Sealing Border Bottom of the typewriter zone */}
                        <tr className="border-b border-black">
                          <td colSpan={180} className="border-y-0 border-b-2 border-black" style={{ height: '4px', padding: 0 }}></td>
                          <td colSpan={44} className="border-y-0 border-b-2 border-black" style={{ height: '4px', padding: 0 }}></td>
                          <td colSpan={36} className="border-y-0 border-b-2 border-black" style={{ height: '4px', padding: 0 }}></td>
                          <td colSpan={50} className="border-y-0 border-b-2 border-black" style={{ height: '4px', padding: 0 }}></td>
                          <td colSpan={50} className="border-y-0 border-b-2 border-black" style={{ height: '4px', padding: 0 }}></td>
                        </tr>

                        {/* -------------------- SECTION 4: CUMULS -------------------- */}
                        <tr className="text-[9.5px] font-bold text-center bg-slate-50/50">
                          <td rowSpan={2} colSpan={18} className="vertical-text-cell text-center">Cumuls</td>
                          <td colSpan={48}>Brut imposable</td>
                          <td colSpan={49}>Indemnités non imposables</td>
                          <td colSpan={49}>Congés</td>
                          <td colSpan={49}>Avantages en nature</td>
                          <td colSpan={49}>Cotisations CNSS</td>
                          <td colSpan={49}>Net fiscal</td>
                          <td colSpan={49}>NET A PAYER</td>
                        </tr>
                        <tr className="font-mono font-bold text-[10.5px] text-center">
                          <td colSpan={48}>{new Intl.NumberFormat('fr-FR').format(val.gross)}</td>
                          <td colSpan={49}>{new Intl.NumberFormat('fr-FR').format(val.logement + val.transport)}</td>
                          <td colSpan={49}>0</td>
                          <td colSpan={49}>0</td>
                          <td colSpan={49}>{new Intl.NumberFormat('fr-FR').format(val.cnss)}</td>
                          <td colSpan={49}>{new Intl.NumberFormat('fr-FR').format(val.netImposable)}</td>
                          <td colSpan={49} className="text-[12px] font-black">{new Intl.NumberFormat('fr-FR').format(val.net)}</td>
                        </tr>

                        {/* -------------------- SECTION 5: TCS, TV, IRPP etc -------------------- */}
                        <tr className="text-[9px] text-center font-bold bg-slate-50/50">
                          <td colSpan={40}>TCS</td>
                          <td colSpan={40}>TV</td>
                          <td colSpan={40}>IRPP</td>
                          <td colSpan={40}>TFSN</td>
                          <td colSpan={40}>Jours cp normaux</td>
                          <td colSpan={40}>Jours cp suppl.</td>
                          <td colSpan={40}>Jours cp pris</td>
                          <td colSpan={40}>Prov. ret. Soc fisc grat.</td>
                          <td colSpan={40}>Cotisations CNAMGS</td>
                        </tr>
                        <tr className="font-mono font-bold text-[10px] text-center">
                          <td colSpan={40}>{new Intl.NumberFormat('fr-FR').format(val.tcs)}</td>
                          <td colSpan={40}>0</td>
                          <td colSpan={40}>{new Intl.NumberFormat('fr-FR').format(val.irpp)}</td>
                          <td colSpan={40}>0</td>
                          <td colSpan={40}>30,00</td>
                          <td colSpan={40}>14,12</td>
                          <td colSpan={40}>0,00</td>
                          <td colSpan={40}>0</td>
                          <td colSpan={40}>{new Intl.NumberFormat('fr-FR').format(val.cnamgs)}</td>
                        </tr>

                        {/* -------------------- SECTION 6: MESSAGE -------------------- */}
                        <tr>
                          <td colSpan={360} className="text-left font-bold py-2 px-3 text-[10px]" style={{ textAlign: 'left' }}>
                            Message : <span className="font-normal font-sans">BULLETIN OFFICIEL DE PAIE (PORTAIL AGENT SEEG)</span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
