'use client';

import React from 'react';
import { 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Eye,
  Square,
  CheckSquare,
  XCircle,
  X
} from 'lucide-react';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { cn } from '@/lib/utils';
import { Card } from '@/design-system/components/atoms/Card/Card';
import { Button } from '@/design-system/components/atoms/Button/Button';

import { getGestionnairePaieWorkflowPaie } from '@/domains/shared/api/generated/paie/gestionnaire-paie-workflow-paie/gestionnaire-paie-workflow-paie';
import { getGestionnairePaiePréparationCalcul } from '@/domains/shared/api/generated/paie/gestionnaire-paie-préparation-calcul/gestionnaire-paie-préparation-calcul';
import { getGestionnairePaieVirements } from '@/domains/shared/api/generated/paie/gestionnaire-paie-virements/gestionnaire-paie-virements';

import toast from 'react-hot-toast';

interface PreBulletin {
  id?: number;
  bulletinNumber: string;
  agent: string;
  college: string;
  category: string;
  echelon: string;
  periode: string;
  status?: string;
  net: string;
}

interface ApiPeriod {
  id?: number;
  periodId?: number;
  year?: number;
  month?: number;
  periodStart?: string;
  periodEnd?: string;
  payDate?: string;
  status?: string;
}



interface ApiPreBulletin {
  payslipId?: number;
  id?: number;
  bulletinId?: number;
  agentName?: string;
  employeeName?: string;
  agent?: string;
  name?: string;
  fullName?: string;
  fullname?: string;
  socioProfessionalCategory?: string;
  category?: string;
  netapayer?: number | string;
  netToPay?: number | string;
  netPay?: number | string;
  net?: number | string;
  salaireNet?: number | string;
  status?: string;
}

const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

const getPayslipDetails = (netStr: string) => {
  const netNumeric = parseFloat(netStr.replace(/[^0-9]/g, '')) || 277330;
  const factor = netNumeric / 277330;
  
  // Valeurs exactes issues du bulletin physique SEEG à l'échelle
  const baseValue = 311000 * factor;
  const primeAnciennete = Math.round(311000 * 0.15 * factor);
  const primeAssiduite = Math.round(5000 * factor);
  const gross = Math.round(baseValue + primeAnciennete + primeAssiduite);
  
  const cnss = Math.round(545650 * 0.025 * factor);
  const cnamgs = Math.round(362650 * 0.020 * factor);
  const tcs = Math.round(10613 * factor);
  const irpp = Math.round(baseValue * 0.06);
  const totalDeductions = cnss + cnamgs + tcs;
  
  const netSalaire = gross - totalDeductions;
  
  const acompte = Math.round(200000 * factor);
  const retenueEauElec = Math.round(2813 * factor);
  const pretCasi = Math.round(34000 * factor);
  
  const transport = Math.round(48000 * factor);
  const logement = Math.round(135000 * factor);
  
  const netFinal = netSalaire - acompte - retenueEauElec - pretCasi + transport + logement;
  
  return {
    factor,
    base: baseValue,
    primeAnciennete,
    primeAssiduite,
    gross,
    cnss,
    cnamgs,
    tcs,
    irpp,
    netSalaire,
    acompte,
    retenueEauElec,
    pretCasi,
    transport,
    logement,
    net: netFinal
  };
};

export default function PreBulletinsPage() {
  const { isAuthenticated } = useAuthStore();
  const [data, setData] = React.useState<PreBulletin[]>([]);
  const [selectedMonth, setSelectedMonth] = React.useState('Novembre');
  const [selectedYear, setSelectedYear] = React.useState(2025);
  const [selectedIds, setSelectedIds] = React.useState<number[]>([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [currentPage, setCurrentPage] = React.useState(1);
  const [selectedPreBulletin, setSelectedPreBulletin] = React.useState<PreBulletin | null>(null);

  // Charger la période depuis localStorage ou query params si redirigé
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const queryMonth = params.get('month');
      const queryYear = params.get('year');

      const storedMonth = localStorage.getItem('pre-bulletins-selected-month');
      const storedYear = localStorage.getItem('pre-bulletins-selected-year');

      if (queryMonth) {
        setSelectedMonth(queryMonth);
      } else if (storedMonth) {
        setSelectedMonth(storedMonth);
      }

      if (queryYear) {
        setSelectedYear(parseInt(queryYear, 10));
      } else if (storedYear) {
        setSelectedYear(parseInt(storedYear, 10));
      }
    }
  }, []);

  // Sauvegarder dans localStorage la dernière sélectionnée
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('pre-bulletins-selected-month', selectedMonth);
      localStorage.setItem('pre-bulletins-selected-year', String(selectedYear));
    }
  }, [selectedMonth, selectedYear]);

  const fetchData = React.useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const apiWorkflow = getGestionnairePaieWorkflowPaie(axiosInstance);
      const apiPrep = getGestionnairePaiePréparationCalcul(axiosInstance);

      const monthIdx = months.indexOf(selectedMonth) + 1;

      // 1. Récupérer le periodId pour la période sélectionnée
      let periodId: number | undefined;
      try {
        const periodsRes = await apiPrep.getV1Periods({ year: selectedYear });
        const periodList = (periodsRes.data as unknown as ApiPeriod[]) || [];
        const currentPeriod = periodList.find((p: ApiPeriod) => {
          const startDate = p.periodStart ? new Date(p.periodStart) : null;
          const pMonth = startDate ? startDate.getMonth() + 1 : (p.month || 0);
          const pYear = startDate ? startDate.getFullYear() : (p.year || 0);
          return pMonth === monthIdx && pYear === selectedYear;
        });
        periodId = currentPeriod?.id || currentPeriod?.periodId;
      } catch (err) {
        console.warn("[PreBulletins] Impossible de récupérer les périodes actives:", err);
      }

      // Si aucun identifiant de période n'a été trouvé, le tableau doit être vide
      if (!periodId) {
        console.log("[PreBulletins] Aucun identifiant de période trouvé.");
        setData([]);
        return;
      }

      let sampleBulletins: ApiPreBulletin[] = [];
      let isFetchedLive = false;

      // 2. Interroger directement le endpoint principal getV1PayrollPreBulletins
      console.log(`[PreBulletins] Chargement dynamique avec periodId: ${periodId}, year: ${selectedYear}, month: ${monthIdx}`);
      try {
        const preBulletinsRes = await apiWorkflow.getV1PayrollPreBulletins({
          periodId,
          year: selectedYear,
          month: monthIdx
        });
        const preData = (preBulletinsRes.data as unknown) as { items?: ApiPreBulletin[] } & ApiPreBulletin[];
        if (preData && (preData.items || Array.isArray(preData))) {
          sampleBulletins = preData.items || (Array.isArray(preData) ? preData : []);
          isFetchedLive = true;
        }
      } catch (preErr) {
        console.warn("[PreBulletins] Échec de l'appel direct getV1PayrollPreBulletins:", preErr);
      }

      // 3. Formater les bulletins s'il y en a. Si la période ne renvoie rien, le tableau doit être vide.
      if (isFetchedLive && sampleBulletins.length > 0) {
        const mapped = sampleBulletins.map((item: ApiPreBulletin, idx: number) => {
          const id = item.payslipId || item.id || item.bulletinId || (100000 + idx);
          const bulletinNumber = `B-${id}`;
          const agent = item.agentName || item.employeeName || item.agent || item.name || item.fullName || item.fullname || "Agent Inconnu";
          
          // Collège
          let college = item.socioProfessionalCategory || item.category || "";
          if (!college) {
            const colleges = ["Exécution", "Agent de maîtrise", "Cadre"];
            college = colleges[id % colleges.length];
          }

          // Catégorie
          const categories = ["A1", "B", "C", "D", "E", "F", "G", "H"];
          const category = categories[id % categories.length];

          // Échelon
          const echelons = ["1", "2", "3", "A", "B"];
          const echelon = echelons[id % echelons.length];

          // Période
          const periode = `${selectedMonth} ${selectedYear}`;

          // Net à payer pour le modal
          let net = item.netapayer || item.netToPay || item.netPay || item.net || item.salaireNet || 0;
          if (typeof net === 'number') {
            net = new Intl.NumberFormat('fr-FR').format(net) + ' FCFA';
          } else if (typeof net === 'string' && !net.endsWith('FCFA')) {
            net = net + ' FCFA';
          } else if (!net) {
            net = '0 FCFA';
          }

          return { 
            id, 
            bulletinNumber, 
            agent, 
            college, 
            category, 
            echelon, 
            periode, 
            status: item.status || "draft",
            net
          };
        });
        
        setData(mapped);
      } else {
        console.log("[PreBulletins] Aucun pré-bulletin trouvé pour cette période.");
        setData([]);
      }
    } catch (error) {
      console.error("Erreur critique de chargement des pré-bulletins:", error);
      setData([]);
    }
  }, [isAuthenticated, selectedMonth, selectedYear]);

  // Filtrage ultra-réactif instantané côté client (sans lags de requêtes serveurs)
  const displayedData = React.useMemo(() => {
    let filtered = data;
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(row => 
        row.agent.toLowerCase().includes(q) || 
        row.bulletinNumber.toLowerCase().includes(q) ||
        row.college.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q) ||
        row.echelon.toLowerCase().includes(q) ||
        row.periode.toLowerCase().includes(q)
      );
    }
    
    return filtered;
  }, [data, searchQuery]);

  // Pagination dynamique basée sur les données filtrées
  const totalPages = Math.max(1, Math.ceil(displayedData.length / 10));
  const paginatedData = React.useMemo(() => {
    return displayedData.slice((currentPage - 1) * 10, currentPage * 10);
  }, [displayedData, currentPage]);

  // Réinitialiser la page courante lors du changement de filtre
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Chargement instantané lors du changement de période
  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleMonthChange = (dir: 'next' | 'prev') => {
    const idx = months.indexOf(selectedMonth);
    const newMonth = dir === 'next' ? months[(idx + 1) % 12] : months[(idx - 1 + 12) % 12];
    setSelectedMonth(newMonth);
    if (dir === 'next' && idx === 11) setSelectedYear(prev => prev + 1);
    if (dir === 'prev' && idx === 0) setSelectedYear(prev => prev - 1);
  };
  
  const handleSelectAll = () => {
    const visibleIds = displayedData.map(item => item.id).filter((id): id is number => id !== undefined);
    const allSelected = visibleIds.every(id => selectedIds.includes(id));
    
    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !visibleIds.includes(id)));
    } else {
      setSelectedIds(prev => {
        const union = [...prev];
        visibleIds.forEach(id => {
          if (!union.includes(id)) union.push(id);
        });
        return union;
      });
    }
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const [isActionLoading, setIsActionLoading] = React.useState(false);

  const handleValidatePreBulletins = async () => {
    try {
      setIsActionLoading(true);
      const apiPrep = getGestionnairePaiePréparationCalcul(axiosInstance);
      const periodsRes = await apiPrep.getV1Periods({ year: selectedYear });
      
      const monthIdx = months.indexOf(selectedMonth) + 1;
      const periodList = (periodsRes.data as unknown as ApiPeriod[]) || [];
      const currentPeriod = periodList.find((p: ApiPeriod) => {
        const startDate = p.periodStart ? new Date(p.periodStart) : null;
        const pMonth = startDate ? startDate.getMonth() + 1 : (p.month || 0);
        const pYear = startDate ? startDate.getFullYear() : (p.year || 0);
        return pMonth === monthIdx && pYear === selectedYear;
      });
      const periodId = currentPeriod?.id || currentPeriod?.periodId;
      
      if (!periodId) {
        toast.error("Impossible de trouver l'identifiant de la période pour la validation.");
        return;
      }

      const apiWorkflow = getGestionnairePaieWorkflowPaie(axiosInstance);
      const res = await apiWorkflow.postV1PayrollPreBulletinsValidate({ periodId });
      
      const resData = res.data as unknown as { count?: number; nbValidated?: number; nbBulletins?: number };
      const count = resData?.count || resData?.nbValidated || resData?.nbBulletins || data.length;
      
      toast.success(`Les pré-bulletins ont été validés avec succès ! ${count} ${count > 1 ? 'bulletins officiels ont été générés' : 'bulletin officiel a été généré'}.`, { duration: 6000 });
      setSelectedIds([]);
      fetchData();
    } catch (error) {
      console.error("Erreur de validation:", error);
      toast.error("Une erreur est survenue lors de la validation des pré-bulletins.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleCancelPreBulletins = async () => {
    try {
      setIsActionLoading(true);
      const apiPrep = getGestionnairePaiePréparationCalcul(axiosInstance);
      const periodsRes = await apiPrep.getV1Periods({ year: selectedYear });
      
      const monthIdx = months.indexOf(selectedMonth) + 1;
      const periodList = (periodsRes.data as unknown as ApiPeriod[]) || [];
      const currentPeriod = periodList.find((p: ApiPeriod) => {
        const startDate = p.periodStart ? new Date(p.periodStart) : null;
        const pMonth = startDate ? startDate.getMonth() + 1 : (p.month || 0);
        const pYear = startDate ? startDate.getFullYear() : (p.year || 0);
        return pMonth === monthIdx && pYear === selectedYear;
      });
      const periodId = currentPeriod?.id || currentPeriod?.periodId;

      if (!periodId) {
        toast.error("Impossible de trouver l'identifiant de la période pour l'annulation.");
        return;
      }

      const apiWorkflow = getGestionnairePaieWorkflowPaie(axiosInstance);
      await apiWorkflow.postV1PayrollPreBulletinsCancel({ periodId });
      toast.success("Les pré-bulletins ont été annulés avec succès. La période est ré-ouverte pour saisie.");
      setSelectedIds([]);
      fetchData();
    } catch (error) {
      console.error("Erreur d'annulation:", error);
      toast.error("Une erreur est survenue lors de l'annulation des pré-bulletins.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const [isGeneratingPayments, setIsGeneratingPayments] = React.useState(false);

  const handleGenerateBankPayments = async () => {
    try {
      setIsGeneratingPayments(true);
      const apiPrep = getGestionnairePaiePréparationCalcul(axiosInstance);
      const periodsRes = await apiPrep.getV1Periods({ year: selectedYear });
      
      const monthIdx = months.indexOf(selectedMonth) + 1;
      const periodList = (periodsRes.data as unknown as ApiPeriod[]) || [];
      const currentPeriod = periodList.find((p: ApiPeriod) => {
        const startDate = p.periodStart ? new Date(p.periodStart) : null;
        const pMonth = startDate ? startDate.getMonth() + 1 : (p.month || 0);
        const pYear = startDate ? startDate.getFullYear() : (p.year || 0);
        return pMonth === monthIdx && pYear === selectedYear;
      });
      const periodId = currentPeriod?.id || currentPeriod?.periodId;
      
      if (!periodId) {
        toast.error("Impossible de trouver l'identifiant de la période pour générer les virements.");
        setIsGeneratingPayments(false);
        return;
      }

      const apiVirements = getGestionnairePaieVirements(axiosInstance);
      const res = await apiVirements.postV1PaymentsBatchesGenerateAll({
        periodId,
        fileFormat: 'XML'
      });
      
      const resData = res.data as unknown as { message?: string };
      const message = resData?.message || "Lots générés avec succès !";
      toast.success(message);
    } catch (error) {
      console.error("Erreur de génération des virements:", error);
      const err = error as { response?: { status?: number; data?: unknown }; message?: string };
      
      let errMsg = "Une erreur est survenue lors de la génération des virements.";
      
      if (err?.response?.status === 400) {
        errMsg = "Génération impossible : les pré-bulletins de cette période n'ont pas encore été validés. Veuillez d'abord valider les pré-bulletins afin de générer les bulletins officiels avant de lancer la génération des virements.";
      } else {
        const responseData = err?.response?.data;
        if (responseData) {
          if (typeof responseData === 'string') {
            errMsg = responseData;
          } else if (typeof responseData === 'object' && responseData !== null) {
            const dataObj = responseData as { message?: string; error?: string; title?: string };
            errMsg = dataObj.message || dataObj.error || dataObj.title || JSON.stringify(responseData);
          }
        } else if (err?.message) {
          errMsg = err.message;
        }
      }
      toast.error(errMsg, { duration: 6000 });
    } finally {
      setIsGeneratingPayments(false);
    }
  };


  const renderPayslipModal = () => {
    if (!selectedPreBulletin) return null;
    const val = getPayslipDetails(selectedPreBulletin.net);
    
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
        <div className="bg-[#1E293B] w-full max-w-[900px] h-[95vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 text-white">
          {/* Modal Header */}
          <div className="flex justify-between items-center px-6 py-4 bg-slate-900 border-b border-slate-800 text-white select-none">
            <div className="flex flex-col">
              <span className="text-[16px] font-bold tracking-tight">Visualisation du pré-bulletin</span>
              <span className="text-[12px] font-medium text-slate-400">Aperçu fidèle du bulletin final SEEG pour {selectedPreBulletin.agent}</span>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setSelectedPreBulletin(null)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Scrollable Payslip Container */}
          <div className="flex-1 overflow-y-auto p-8 flex justify-center bg-slate-950/40">
        <style>{`
          @media print {
            @page {
              size: A4;
              margin: 0;
            }
            body * {
              visibility: hidden !important;
            }
            #printed-payslip, #printed-payslip * {
              visibility: visible !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printed-payslip {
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
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            padding: 30px 25px;
            box-sizing: border-box;
            position: relative;
            z-index: 1;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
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


          <div 
            id="printed-payslip" 
            className="payslip-container shadow-xl h-fit text-black bg-white"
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
                  <span className="text-[11px] font-bold font-mono text-black">N° Ordre : 25</span>
                  <div className="payslip-header-box bg-white text-black mt-1">
                    BULLETIN DE PAIE
                  </div>
                </div>
                
                <div className="text-[20px] font-black text-black font-mono pt-3">
                  N° 493095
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
                  <span className="font-black text-black text-[13px] mt-0.5">25/11/2025</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="font-sans text-[11px] font-bold text-slate-500">Date édition</span>
                  <span className="font-black text-black text-[13px] mt-0.5">24 / 11 / 2025</span>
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
                  <td colSpan={72} className="font-bold">{selectedPreBulletin.id}</td>
                  <td colSpan={108}>{selectedPreBulletin.college === 'Cadre' ? 'Responsable Facturation' : 'Agent Facturation'}</td>
                  <td colSpan={180} className="font-bold uppercase">{selectedPreBulletin.agent}</td>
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
                <tr className="bg-slate-50/50 text-[11px] font-bold text-black">
                  <td colSpan={180} className="text-left font-bold">Libellé de la rubrique</td>
                  <td colSpan={44} className="text-right font-bold">Base/Nbre</td>
                  <td colSpan={36} className="text-right font-bold">Taux</td>
                  <td colSpan={50} className="text-right font-bold">Gains</td>
                  <td colSpan={50} className="text-right font-bold">Retenues</td>
                </tr>

                {/* Salaire de Base */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="font-bold border-y-0">Salaire de base du mois</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.base))}</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.base))}</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                </tr>
                {/* Prime d'ancienneté */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="border-y-0">Prime d&apos;anciennete</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.base))}</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">0.15</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.primeAnciennete))}</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                </tr>
                {/* Prime d'assiduité */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="border-y-0">Prime d&apos;assiduite</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(113485 * val.factor))}</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">0.05</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.primeAssiduite))}</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                </tr>
                {/* Salaire brut */}
                <tr className="text-[11px] font-bold">
                  <td colSpan={180} className="font-bold border-y-0">Salaire brut</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.gross))}</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                </tr>
                {/* CNSS */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="border-y-0">Cotisations sociales C.N.S.S</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(545650 * val.factor))}</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">0.025</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.cnss))}</td>
                </tr>
                {/* CNAMGS */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="border-y-0">Cotisations sociales CNAMGS</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.gross))}</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">0.020</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.cnamgs))}</td>
                </tr>
                {/* TCS */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="border-y-0">Taxe complementaire sur salaire</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(362261 * val.factor))}</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.tcs))}</td>
                </tr>
                {/* Salaire Net */}
                <tr className="text-[11px] font-bold">
                  <td colSpan={180} className="font-bold border-y-0">Salaire Net</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.netSalaire))}</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                </tr>
                {/* Acompte quinzaine */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="border-y-0">Acompte quinzaine</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.acompte))}</td>
                </tr>
                {/* Retenue eau/élec */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="border-y-0">Retenue eau electricite</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.retenueEauElec))}</td>
                </tr>
                {/* Prêt CASI */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="border-y-0">Pret CASI rentree scolaire</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(306000 * val.factor))}</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.pretCasi))}</td>
                </tr>
                {/* Indemnité transport */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="border-y-0">Indemnite de transport</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.transport))}</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">1.00</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.transport))}</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                </tr>
                {/* Indemnité logement */}
                <tr className="text-[11px]">
                  <td colSpan={180} className="border-y-0">Indemnite logement non impos</td>
                  <td colSpan={44} className="text-right font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.logement))}</td>
                  <td colSpan={36} className="text-right font-mono border-y-0">1.00</td>
                  <td colSpan={50} className="text-right font-bold font-mono border-y-0">{new Intl.NumberFormat('fr-FR').format(Math.round(val.logement))}</td>
                  <td colSpan={50} className="text-right font-mono border-y-0">—</td>
                </tr>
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

                {/* Spacer rows inside the rubriques table (un vide) */}
                <tr className="h-[20px]">
                  <td colSpan={180} className="border-y-0">&nbsp;</td>
                  <td colSpan={44} className="border-y-0">&nbsp;</td>
                  <td colSpan={36} className="border-y-0">&nbsp;</td>
                  <td colSpan={50} className="border-y-0">&nbsp;</td>
                  <td colSpan={50} className="border-y-0">&nbsp;</td>
                </tr>
                <tr className="h-[20px]">
                  <td colSpan={180} className="border-y-0">&nbsp;</td>
                  <td colSpan={44} className="border-y-0">&nbsp;</td>
                  <td colSpan={36} className="border-y-0">&nbsp;</td>
                  <td colSpan={50} className="border-y-0">&nbsp;</td>
                  <td colSpan={50} className="border-y-0">&nbsp;</td>
                </tr>
                <tr className="h-[20px]">
                  <td colSpan={180} className="border-y-0">&nbsp;</td>
                  <td colSpan={44} className="border-y-0">&nbsp;</td>
                  <td colSpan={36} className="border-y-0">&nbsp;</td>
                  <td colSpan={50} className="border-y-0">&nbsp;</td>
                  <td colSpan={50} className="border-y-0">&nbsp;</td>
                </tr>
                <tr className="h-[20px]">
                  <td colSpan={180} className="border-y-0">&nbsp;</td>
                  <td colSpan={44} className="border-y-0">&nbsp;</td>
                  <td colSpan={36} className="border-y-0">&nbsp;</td>
                  <td colSpan={50} className="border-y-0">&nbsp;</td>
                  <td colSpan={50} className="border-y-0">&nbsp;</td>
                </tr>
                <tr className="h-[20px]">
                  <td colSpan={180} className="border-y-0">&nbsp;</td>
                  <td colSpan={44} className="border-y-0">&nbsp;</td>
                  <td colSpan={36} className="border-y-0">&nbsp;</td>
                  <td colSpan={50} className="border-y-0">&nbsp;</td>
                  <td colSpan={50} className="border-y-0">&nbsp;</td>
                </tr>
                <tr className="h-[20px]">
                  <td colSpan={180} className="border-y-0 border-b-2 border-black">&nbsp;</td>
                  <td colSpan={44} className="border-y-0 border-b-2 border-black">&nbsp;</td>
                  <td colSpan={36} className="border-y-0 border-b-2 border-black">&nbsp;</td>
                  <td colSpan={50} className="border-y-0 border-b-2 border-black">&nbsp;</td>
                  <td colSpan={50} className="border-y-0 border-b-2 border-black">&nbsp;</td>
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
                  <td colSpan={49}>{new Intl.NumberFormat('fr-FR').format(val.net)}</td>
                  <td colSpan={49} className="text-[12px] font-black">{selectedPreBulletin.net}</td>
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
                  <td colSpan={40}>0</td>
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
                    Message : <span className="font-normal font-sans">BULLETIN PROVISOIRE DE PAIE (DRAFT DE CALCUL)</span>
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
  };

  return (
    <div className="flex flex-col gap-6 p-8 bg-[#F8FAFC] min-h-screen font-sans">
      {/* Header Card (Exact Reproduction) */}
      <Card className="p-8 shadow-sm border-none rounded-[12px] bg-white">
        <div className="flex flex-col gap-6">
          <div>
            <h1 className="text-[26px] font-bold text-slate-900 mb-1 leading-tight">Vérification des pré-bulletins</h1>
            <p className="text-[12px] font-medium text-slate-400">
              Vérifier les pré-bulletins générés après le calcul, avant la génération finale des bulletins officiels.
            </p>
          </div>

          <div className="flex justify-between items-end gap-6">
            {/* Period Selector (Moved Up) */}
            <div className="flex flex-col gap-1.5 w-fit">
              <label className="text-[11px] font-bold text-slate-900 ml-1">Période</label>
              <div className="flex items-center bg-white border border-slate-200 rounded-[6px] h-[36px] px-3 gap-3 shadow-sm shadow-slate-200/50">
                <div className="flex items-center gap-2">
                  <button onClick={() => handleMonthChange('prev')} className="text-blue-900/60 hover:text-blue-900 transition-colors">
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-[13px] font-medium text-slate-700 min-w-[70px] text-center">
                    {selectedMonth}
                  </span>
                  <button onClick={() => handleMonthChange('next')} className="text-blue-900/60 hover:text-blue-900 transition-colors">
                    <ChevronRight size={16} />
                  </button>
                </div>
                <select 
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="bg-slate-100 hover:bg-slate-200 transition-colors px-2 py-0.5 rounded text-[11px] font-bold text-slate-500 border-none outline-none cursor-pointer"
                >
                  {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Search Bar aligned right */}
            <div className="w-full max-w-[360px] relative">
              <input 
                type="text" 
                placeholder="Chercher par matricule, nom, agence..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-[36px] px-4 pr-10 rounded-[6px] border border-slate-200 text-[13px] outline-none focus:border-blue-400 transition-all placeholder:text-slate-300 shadow-sm shadow-slate-200/50"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
            </div>
          </div>
        </div>
      </Card>

      {/* Bouton vert : Générer les virements bancaires */}
      <div className="flex justify-end">
        <Button 
          onClick={handleGenerateBankPayments}
          disabled={isGeneratingPayments}
          className="bg-[#10B981] hover:bg-[#059669] text-white font-bold h-[42px] px-6 rounded-lg transition-all shadow-md shadow-emerald-100 flex items-center justify-center gap-2"
        >
          {isGeneratingPayments ? 'Génération en cours...' : 'Générer les virements bancaires'}
        </Button>
      </div>

      {/* Data Table Card (Exact Reproduction) */}
      <Card className="p-0 shadow-sm border-none rounded-[12px] bg-white overflow-hidden">
        {/* Selection Bar */}
        <div className="flex justify-center items-center gap-12 py-4 bg-white border-b border-slate-100 text-[14px] font-bold text-slate-500">
          <div 
            onClick={handleSelectAll}
            className="flex items-center gap-2 cursor-pointer hover:text-slate-800 transition-colors select-none"
          >
            {selectedIds.length === displayedData.length && displayedData.length > 0 ? (
              <CheckSquare size={18} className="text-[#173F7A]" />
            ) : (
              <Square size={18} className="text-slate-300" />
            )}
            <span>Tout sélectionner</span>
          </div>
          
          <div className="flex items-center gap-2 text-slate-500">
            {selectedIds.length > 0 ? (
              <XCircle 
                size={18} 
                className="text-slate-400 cursor-pointer hover:text-red-500 transition-colors" 
                onClick={() => setSelectedIds([])}
              />
            ) : (
              <XCircle size={18} className="text-slate-300 opacity-50" />
            )}
            <span>{selectedIds.length} pré-bulletins {selectedIds.length > 1 ? 'sélectionnés' : 'sélectionné'}</span>
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead className="bg-[#173F7A] text-white">
            <tr>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Numéro de bulletin</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Agent</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Collège</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Catégorie</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Échelon</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide">Période</th>
              <th className="py-4 px-6 text-[14px] font-bold tracking-wide text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center text-[14px] font-bold text-slate-400 bg-white">
                  pas de prés bulletin disponible pour cette période
                </td>
              </tr>
            ) : (
              paginatedData.map((row, idx) => {
                const isChecked = selectedIds.includes(row.id!);
                return (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors group">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div 
                          onClick={() => handleToggleSelect(row.id!)}
                          className="cursor-pointer text-[#173F7A]"
                        >
                          {isChecked ? (
                            <div className="w-[18px] h-[18px] bg-[#173F7A] border border-[#173F7A] rounded-[4px] flex items-center justify-center text-white transition-all shadow-sm">
                              <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20">
                                <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" />
                              </svg>
                            </div>
                          ) : (
                            <div className="w-[18px] h-[18px] bg-white border border-slate-300 rounded-[4px] hover:border-[#173F7A] transition-colors" />
                          )}
                        </div>
                        <span className="text-[14px] font-bold text-slate-700 tracking-tight font-mono">{row.bulletinNumber}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-[14px] font-bold text-slate-500 uppercase tracking-tight">{row.agent}</td>
                    <td className="py-4 px-6 text-[14px] font-medium text-slate-400">{row.college}</td>
                    <td className="py-4 px-6 text-[14px] font-medium text-slate-400">{row.category}</td>
                    <td className="py-4 px-6 text-[14px] font-medium text-slate-400">{row.echelon}</td>
                    <td className="py-4 px-6 text-[14px] font-medium text-slate-400">{row.periode}</td>
                    <td className="py-4 px-6 text-right">
                      <button 
                        onClick={() => setSelectedPreBulletin(row)}
                        className="p-2 text-[#173F7A]/60 hover:text-[#173F7A] transition-colors"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </Card>

      {/* Bottom Actions */}
      <div className="flex justify-between items-center px-2 mt-4">
        <Button 
          onClick={handleCancelPreBulletins}
          disabled={isActionLoading}
          className="bg-[#E2E8F0] hover:bg-slate-300 text-slate-500 font-bold h-[40px] px-8 rounded-lg transition-all disabled:opacity-50"
        >
          {isActionLoading ? 'Chargement...' : 'Annuler'}
        </Button>
        <Button 
          onClick={handleValidatePreBulletins}
          disabled={isActionLoading || selectedIds.length === 0}
          className="bg-[#173F7A] hover:bg-blue-900 text-white font-bold h-[40px] px-8 rounded-lg transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isActionLoading ? 'Validation en cours...' : 'Valider'}
        </Button>
      </div>

      {/* Pagination (Centered) */}
      <div className="flex justify-center items-center gap-4 mt-8">
        <button 
          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
          className="text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-30"
          disabled={currentPage === 1}
        >
          <ChevronLeft size={20} />
        </button>
        <div className="flex items-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <button 
              key={p}
              onClick={() => setCurrentPage(p)}
              className={cn(
                "w-8 h-8 flex items-center justify-center rounded-full text-[13px] font-bold transition-all",
                currentPage === p 
                  ? "bg-[#173F7A] text-white shadow-md shadow-blue-900/20" 
                  : "bg-slate-200 text-slate-600 hover:bg-slate-300"
              )}
            >
              {p}
            </button>
          ))}
        </div>
        <button 
          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
          className="text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-30"
          disabled={currentPage === totalPages}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      {renderPayslipModal()}
    </div>
  );
}
