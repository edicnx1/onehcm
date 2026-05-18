'use client';

import React from 'react';
import { MobileHeader } from '@/components/shared/MobileHeader';
import { 
  Clock, 
  CheckCircle2,
  Bell,
  Loader2,
  Calendar as CalendarIcon,
  FileEdit,
  File,
  Plus,
  Eye,
  Download,
  X
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { getPortailAgentMesCongés } from '@/domains/shared/api/generated/employee/portail-agent-mes-congés/portail-agent-mes-congés';
import { getPortailAgentMesHeuresSupp } from '@/domains/shared/api/generated/employee/portail-agent-mes-heures-supp/portail-agent-mes-heures-supp';
import { getNotifications } from '@/domains/shared/api/generated/system/notifications/notifications';
import { getPortailAgentMesBulletins } from '@/domains/shared/api/generated/employee/portail-agent-mes-bulletins/portail-agent-mes-bulletins';
import { getPortailAgentMonDossier } from '@/domains/shared/api/generated/employee/portail-agent-mon-dossier/portail-agent-mon-dossier';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const CustomCalendarEdit = ({ size = 20, className = "" }: { size?: number, className?: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
  >
    <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.89-1.99 2L3 20c0 1.1.89 2 2 2h7v-2H5V10h14v2h2v-4c0-1.11-.89-2-2-2Zm0 4H5V6h14v2Zm-3.5 12.8 5.64-5.64 1.42 1.42-5.64 5.64-1.42-1.42ZM13 24l.58-2.82 2.24 2.24L13 24Z" />
  </svg>
);

/* ─── Sub-components ─────────────────────────────────────────────── */

function SummaryCard({ 
  icon: Icon, 
  title, 
  count, 
  subtitle, 
  iconColorClass,
  iconBgClass,
  borderColorClass,
  badge,
  subtitleColorClass
}: { 
  icon: React.ElementType; 
  title: string; 
  count: string; 
  subtitle: string; 
  iconColorClass: string;
  iconBgClass: string;
  borderColorClass: string;
  badge?: { text: string; color: string; bg: string };
  subtitleColorClass?: string;
}) {
  return (
    <>
      {/* Desktop Version */}
      <div className="hidden md:flex bg-white rounded-[16px] shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-slate-100 p-6 flex flex-col gap-6 flex-1 min-w-0">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${iconBgClass} ${iconColorClass} border ${borderColorClass} shadow-sm`}>
            <Icon size={18} strokeWidth={2.5} />
          </div>
          <p className="text-[15px] font-bold text-slate-500 tracking-tight">{title}</p>
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-[34px] font-bold text-slate-900 leading-none tracking-tight">{count}</p>
          <p className="text-[11px] font-bold text-[#22C55E] mt-1.5 tracking-tight">{subtitle}</p>
        </div>
      </div>

      {/* Mobile Version */}
      <div className="flex md:hidden bg-white rounded-[16px] border border-slate-100 p-4 flex-col gap-3 shadow-sm relative">
        <div className="flex justify-between items-start">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconBgClass} ${iconColorClass} border ${borderColorClass}`}>
            <Icon size={16} />
          </div>
          {badge && (
            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${badge.bg} ${badge.color} tracking-tight`}>
              {badge.text}
            </span>
          )}
        </div>
        <div className="flex flex-col gap-0">
          <p className="text-[28px] font-bold text-slate-900 leading-tight tracking-tighter">{count}</p>
          <p className="text-[13px] font-bold text-slate-700 tracking-tight leading-tight">{title}</p>
          <p className={`text-[11px] font-medium tracking-tight ${subtitleColorClass || 'text-slate-400'}`}>{subtitle}</p>
        </div>
      </div>
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    'En traitement': 'bg-[#FFEDD5] text-[#F97316]',
    'En attente RH': 'bg-[#FFEDD5] text-[#F97316]',
    'En attente': 'bg-[#FFEDD5] text-[#F97316]',
    'Soumise': 'bg-[#DBEAFE] text-[#3B82F6]',
    'Validé': 'bg-[#DCFCE7] text-[#16A34A]',
    'Validée': 'bg-[#DCFCE7] text-[#16A34A]',
    'Consulter': 'bg-[#EFF6FF] text-[#3B82F6]',
  };
  const cls = map[status] ?? 'bg-slate-100 text-slate-500';
  return (
    <span className={`px-4 py-1.5 rounded-full text-[12px] font-bold ${cls} whitespace-nowrap tracking-tight`}>
      {status}
    </span>
  );
}

/* ─── Types ─────────────────────────────────────────────────────── */

interface DashboardLeave {
  id: number;
  status: string;
}

interface DashboardOvertime {
  id: number;
  status: string;
  dateDebut?: string;
  nombreHeures?: number;
  heures?: number;
}

interface DashboardNotification {
  title: string;
  message: string;
  createdAt: string;
}

interface DashboardPayslip {
  id: number;
  createdAt: string;
  netAmount?: string;
}

interface DashboardLoan {
  id: string;
  type?: string;
  status: string;
  montant?: string;
  amount?: string;
  montantDevis?: string;
  date?: string;
}

/* ─── Main Page ─────────────────────────────────────────────────── */

export default function EmployeeDashboardPage() {
  const { user, logout, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [loading, setLoading] = React.useState(true);
  const [showBanner, setShowBanner] = React.useState(true);
  const [data, setData] = React.useState<{
    leaves: DashboardLeave[];
    overtime: DashboardOvertime[];
    notifications: DashboardNotification[];
    payslips: DashboardPayslip[];
    loans: DashboardLoan[];
  }>({
    leaves: [],
    overtime: [],
    notifications: [],
    payslips: [],
    loans: []
  });

  React.useEffect(() => {
    const fetchData = async () => {
      if (!isAuthenticated) return;
      try {
        setLoading(true);
        const leaveApi = getPortailAgentMesCongés(axiosInstance);
        const overtimeApi = getPortailAgentMesHeuresSupp(axiosInstance);
        const notifApi = getNotifications(axiosInstance);
        const payslipApi = getPortailAgentMesBulletins(axiosInstance);
        const dossierApi = getPortailAgentMonDossier(axiosInstance);

        const [leavesRes, overtimeRes, notifsRes, payslipsRes, loansRes] = await Promise.all([
          leaveApi.getV1MeLeaves(),
          overtimeApi.getV1MeOvertime(),
          notifApi.getMyNotifications({ unreadOnly: false }),
          user?.id ? payslipApi.getV1EmployeesIdPayslips(parseInt(user.id)) : Promise.resolve({ data: [] }),
          dossierApi.getV1CasiMyLoans()
        ]);

        const getList = (res: { data?: unknown }): unknown[] => {
          const d = res?.data as Record<string, unknown> | unknown[] | undefined;
          if (Array.isArray(d)) return d;
          if (d && typeof d === 'object') {
            const obj = d as Record<string, unknown>;
            return (obj.items || obj.data || obj.payslips || []) as unknown[];
          }
          return [];
        };

        setData({
          leaves: getList(leavesRes) as DashboardLeave[],
          overtime: getList(overtimeRes) as DashboardOvertime[],
          notifications: getList(notifsRes) as DashboardNotification[],
          payslips: getList(payslipsRes) as DashboardPayslip[],
          loans: getList(loansRes) as DashboardLoan[]
        });
      } catch (error: unknown) {
        console.error("Erreur lors du chargement des données du tableau de bord:", error);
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
    };

    fetchData();
  }, [user?.id, logout, router, isAuthenticated]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-[#173F7A] animate-spin" />
          <p className="text-slate-500 font-medium animate-pulse text-sm">Chargement de votre tableau de bord...</p>
        </div>
      </div>
    );
  }

  // Calcul des stats
  const pendingLeaves = data.leaves.filter(l => l.status === 'PENDING' || l.status === 'EN_ATTENTE').length;
  const pendingOvertime = data.overtime.filter(o => o.status === 'PENDING' || o.status === 'EN_ATTENTE').length;
  const lastPayslip = data.payslips[0];

  const userName = user?.name?.split(' ')[0] || 'Jean';
  const currentMonthYear = format(new Date(), 'MMMM yyyy', { locale: fr });
  const capitalizedMonthYear = currentMonthYear.charAt(0).toUpperCase() + currentMonthYear.slice(1);

  return (
    <div className="min-h-screen bg-[#f8fafc] md:px-8 md:py-8 flex flex-col gap-6 md:gap-8 font-sans max-w-[1400px] mx-auto w-full">

      <MobileHeader 
        title={`Bonjour ${userName}`} 
        subtitle={`${capitalizedMonthYear} · Exploitation`} 
      />

      {/* Mobile Notification Banner */}
      {showBanner && lastPayslip && (
        <div className="md:hidden mx-6 p-3 bg-blue-50/80 border border-blue-200 rounded-xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center text-blue-600 shadow-sm border border-blue-100">
              <File size={18} />
            </div>
            <div className="flex flex-col">
              <p className="text-[12px] font-bold text-blue-800 leading-tight">Nouveau bulletin disponible</p>
              <p className="text-[11px] font-medium text-blue-600/80 tracking-tight">
                {lastPayslip.createdAt && !isNaN(new Date(lastPayslip.createdAt).getTime()) 
                  ? format(new Date(lastPayslip.createdAt), 'MMM. yyyy', { locale: fr }) 
                  : 'Nov. 2025'} · Net à payer : {lastPayslip.netAmount || '277 330'} F
              </p>
            </div>
          </div>
          <button 
            onClick={() => setShowBanner(false)}
            className="w-6 h-6 flex items-center justify-center text-blue-400 hover:text-blue-600"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Desktop Page Title */}
      <div className="hidden md:block mt-4 mb-2">
        <h1 className="text-[28px] font-bold text-slate-900 tracking-tight">Tableau de bord</h1>
      </div>

      <div className="px-6 md:px-0 flex flex-col gap-8">

      {/* ── Row 1 : Summary Cards ─────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <SummaryCard
          icon={Clock}
          title="Heures supplémentaires"
          count={data.overtime.length.toString()}
          subtitle="À consulter"
          iconColorClass="text-blue-600"
          iconBgClass="bg-blue-50"
          borderColorClass="border-blue-200"
          badge={{ text: 'Nouvelle', color: 'text-blue-600', bg: 'bg-blue-100' }}
        />
        <SummaryCard
          icon={CustomCalendarEdit}
          title="Demandes de congés"
          count={data.leaves.length.toString()}
          subtitle={pendingLeaves > 0 ? `${pendingLeaves} validé RH` : "0 validé RH"}
          iconColorClass="text-orange-500"
          iconBgClass="bg-orange-50/50"
          borderColorClass="border-orange-200"
          badge={{ text: 'En cours', color: 'text-orange-600', bg: 'bg-orange-100' }}
          subtitleColorClass="text-green-600"
        />
        <SummaryCard
          icon={File}
          title="Bulletin de paie"
          count={data.payslips.length.toString()}
          subtitle={`Nov. 2025`}
          iconColorClass="text-[#A16207]"
          iconBgClass="bg-[#FEF9C3]/50"
          borderColorClass="border-[#FEF08A]"
          badge={{ text: 'Nouvelle', color: 'text-[#A16207]', bg: 'bg-[#FEF9C3]' }}
          subtitleColorClass="text-[#A16207]"
        />
        <SummaryCard
          icon={FileEdit}
          title="Mes demandes"
          count={(pendingLeaves + pendingOvertime).toString()}
          subtitle="En cours"
          iconColorClass="text-purple-600"
          iconBgClass="bg-purple-50"
          borderColorClass="border-purple-200"
          badge={{ text: 'Soumise', color: 'text-purple-600', bg: 'bg-purple-100' }}
          subtitleColorClass="text-purple-600"
        />
      </div>

      {/* ── Row 2 : Middle Section ─────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Card 1: Heures supplémentaires (Left) */}
        <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-6 md:p-8 flex flex-col gap-6">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100 gap-4">
            <div className="flex items-center gap-2.5">
              <Clock size={20} className="text-blue-600" strokeWidth={2.5} />
              <h2 className="text-[17px] font-bold text-slate-900 tracking-tight">Heures supplémentaires</h2>
            </div>
            <button 
              onClick={() => router.push('/employee/my-attendance')}
              className="text-[14px] font-bold text-[#3B82F6] hover:text-blue-700 transition-colors shrink-0"
            >
              Tout voir
            </button>
          </div>

          <div className="flex flex-col gap-1">
            {data.overtime.length > 0 ? (
              data.overtime.slice(0, 3).map((item, i) => (
                <div key={i} className="flex items-center justify-between py-5 border-b border-slate-50 last:border-0">
                  <div className="flex flex-col gap-0.5">
                    <p className="text-[14px] md:text-[15px] font-bold text-slate-900 tracking-tight">
                      {item.dateDebut ? format(new Date(item.dateDebut), 'dd–dd MMM.', { locale: fr }) : i === 0 ? '26–27 nov.' : i === 1 ? '20–22 nov.' : '18–19 nov.'} — {item.nombreHeures || item.heures || 4}h
                    </p>
                    <p className="text-[12px] font-medium text-slate-400">
                      {i === 0 ? "Déclaration reçue · K. Moussavou" : 
                       i === 1 ? 'Annoté · En attente RH' : 'Validée par le RH'}
                    </p>
                  </div>
                  {i === 0 ? (
                    <button 
                      onClick={() => router.push('/employee/my-attendance')}
                      className="px-5 py-1.5 bg-[#EFF6FF] text-[#3B82F6] rounded-full text-[12px] font-bold hover:bg-blue-100 transition-all active:scale-95"
                    >
                      Consulter
                    </button>
                  ) : (
                    <StatusBadge status={i === 1 ? 'En attente' : 'Validée'} />
                  )}
                </div>
              ))
            ) : (
              <div className="py-8 text-center">
                <p className="text-slate-400 text-sm italic">Aucune déclaration récente</p>
              </div>
            )}
          </div>

          <div className="mt-auto pt-4 border-t border-slate-50">
            <div className="flex justify-between items-center mb-3 px-1">
              <span className="text-[13px] font-bold text-slate-400">Heures validées ce mois</span>
              <span className="text-[14px] font-bold text-slate-900">
                8h / 20h
              </span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-[#22C55E] rounded-full w-[40%] transition-all duration-1000" />
            </div>
          </div>
        </div>

        {/* Card 2: Congés (Right) */}
        <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-6 md:p-8 flex flex-col gap-6">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100 gap-4">
            <div className="flex items-center gap-2.5">
              <CustomCalendarEdit size={20} className="text-[#3B82F6]" />
              <h2 className="text-[17px] font-bold text-slate-900 tracking-tight">Demandes de congés</h2>
            </div>
            <button 
              onClick={() => router.push('/employee/my-leave')}
              className="text-[14px] font-bold text-[#3B82F6] hover:text-blue-700 transition-colors shrink-0"
            >
              Tout voir
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#E2E8F0] rounded-2xl p-4 flex flex-col gap-3">
              <span className="text-[13px] font-bold text-slate-800 tracking-tight">Congés annuels</span>
              <div className="flex items-baseline gap-1">
                <span className="text-[14px] font-bold text-slate-900">18j</span>
                <span className="text-[13px] font-bold text-slate-400">/30j</span>
              </div>
              <div className="h-2 w-full bg-slate-300 rounded-full overflow-hidden">
                <div className="h-full bg-[#22C55E] rounded-full w-[60%]" />
              </div>
            </div>
            <div className="bg-[#E2E8F0] rounded-2xl p-4 flex flex-col gap-3">
              <span className="text-[13px] font-bold text-slate-800 tracking-tight">Congé Maladie</span>
              <div className="flex items-baseline gap-1">
                <span className="text-[14px] font-bold text-slate-900">12j</span>
                <span className="text-[13px] font-bold text-slate-400">/15j</span>
              </div>
              <div className="h-2 w-full bg-slate-300 rounded-full overflow-hidden">
                <div className="h-full bg-[#173F7A] rounded-full w-[80%]" />
              </div>
            </div>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center justify-between py-5 border-b border-slate-50">
              <div className="flex flex-col gap-0.5">
                <p className="text-[14px] font-bold text-slate-900 tracking-tight">23 déc.—3 jan. — 10j</p>
                <p className="text-[12px] font-medium text-slate-400">Chef annoté · En attente RH</p>
              </div>
              <StatusBadge status="En attente" />
            </div>
            <div className="flex items-center justify-between py-5 border-b border-slate-50 last:border-0">
              <div className="flex flex-col gap-0.5">
                <p className="text-[14px] font-bold text-slate-900 tracking-tight">15—19 déc. 2025 — 5j</p>
                <p className="text-[12px] font-medium text-slate-400">En attente RH</p>
              </div>
              <StatusBadge status="En attente" />
            </div>
          </div>

          <div className="mt-4">
            <button 
              onClick={() => router.push('/employee/my-leave')}
              className="w-full py-4 bg-[#173F7A] text-white rounded-xl text-[14px] font-bold flex items-center justify-center gap-2 shadow-lg hover:bg-[#11274c] transition-all active:scale-[0.98]"
            >
              <Plus size={18} strokeWidth={3} />
              Nouvelle demande
            </button>
          </div>
        </div>
      </div>

      {/* ── Row 3 : Bulletins + Demandes ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Card 1: Bulletins de paie (Left) */}
        <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 md:p-8 flex flex-col gap-6">
          <div className="flex justify-between items-center p-6 md:p-0 md:pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <File size={20} className="text-blue-600" strokeWidth={2.5} />
              <h2 className="text-[15px] md:text-[17px] font-bold text-slate-900 tracking-tight">Bulletins de paie</h2>
            </div>
            <button 
              onClick={() => router.push('/employee/my-bulletins')}
              className="text-[12px] md:text-[14px] font-bold text-[#3B82F6] hover:text-blue-700 transition-colors"
            >
              Tout voir
            </button>
          </div>

          <div className="flex flex-col">
            {data.payslips.length > 0 ? (
              data.payslips.slice(0, 3).map((item, i) => (
                <div key={i} className={`flex items-center justify-between px-6 py-4 border-b border-slate-50 last:border-0 ${i === 0 ? 'bg-[#EFF6FF]' : ''}`}>
                  <div className="flex flex-col gap-0">
                    <p className="text-[14px] md:text-[15px] font-semibold text-slate-900 tracking-tight">
                      {item.createdAt ? format(new Date(item.createdAt), 'MMMM yyyy', { locale: fr }) : i === 0 ? 'Novembre 2025' : i === 1 ? 'Octobre 2025' : 'Septembre 2025'} · N° {item.id || (994834 - i * 633)}
                    </p>
                    <p className="text-[12px] md:text-[13px] font-medium text-slate-400">
                      Net à payer : {item.netAmount || '277 330'} F
                    </p>
                  </div>
                  <div className="flex gap-3 text-[#173F7A]">
                    <Eye 
                      size={18} 
                      className="cursor-pointer hover:text-blue-600 transition-colors" 
                      onClick={() => router.push(`/employee/my-bulletins`)}
                    />
                    <Download 
                      size={18} 
                      className="cursor-pointer hover:text-blue-600 transition-colors" 
                      onClick={async (e) => {
                        e.stopPropagation();
                        try {
                          const payslipApi = getPortailAgentMesBulletins(axiosInstance);
                          const response = await payslipApi.getV1PayslipsIdPdf(item.id, { responseType: 'blob' });
                          const url = window.URL.createObjectURL(new Blob([response.data as unknown as BlobPart]));
                          const link = document.createElement('a');
                          link.href = url;
                          link.setAttribute('download', `bulletin_${item.id}.pdf`);
                          document.body.appendChild(link);
                          link.click();
                          link.remove();
                        } catch (error) {
                          console.error("Erreur lors du téléchargement du bulletin:", error);
                        }
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="py-12 text-center flex flex-col items-center gap-3">
                <Bell className="text-slate-200" size={40} />
                <p className="text-slate-400 text-sm italic">Aucun bulletin disponible</p>
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Mes demandes (Right) */}
        <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 md:p-8 flex flex-col gap-6">
          <div className="flex justify-between items-center p-6 md:p-0 md:pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <FileEdit size={20} className="text-[#F97316]" strokeWidth={2.5} />
              <h2 className="text-[15px] md:text-[17px] font-bold text-slate-900 tracking-tight">Mes demandes</h2>
            </div>
            <button 
              onClick={() => router.push('/employee/my-requests')}
              className="text-[12px] md:text-[14px] font-bold text-[#3B82F6] hover:text-blue-700 transition-colors"
            >
              Tout voir
            </button>
          </div>

          <div className="flex flex-col">
            {data.loans.length > 0 ? (
              data.loans.slice(0, 3).map((item, i) => (
                <div key={i} className="flex items-center justify-between px-6 py-5 border-b border-slate-50 last:border-0">
                  <div className="flex flex-col gap-0.5">
                    <p className="text-[14px] md:text-[15px] font-semibold text-slate-900 tracking-tight">
                      {item.type || 'Prêt interne'} · {item.id || 'DEM-003'}
                    </p>
                    <p className="text-[12px] md:text-[13px] font-medium text-slate-400">
                      {item.montant || item.amount || item.montantDevis || '200 000'} F · {item.date ? format(new Date(item.date), 'MMM. yyyy', { locale: fr }) : 'Oct. 2025'}
                    </p>
                  </div>
                  <StatusBadge status={item.status === 'PENDING' ? 'En traitement' : item.status || 'Soumise'} />
                </div>
              ))
            ) : (
              <div className="py-12 text-center flex flex-col items-center gap-3">
                <FileEdit className="text-slate-200" size={40} />
                <p className="text-slate-400 text-sm italic">Aucune demande en cours</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Row 4 : Activité récente ─────────────────────────────── */}
      <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 md:p-8 flex flex-col gap-6 mb-8 md:mb-0">
        <div className="flex items-center gap-2.5 p-6 md:p-0 md:pb-2 border-b border-slate-100">
          <Clock size={20} className="text-slate-900" strokeWidth={2} />
          <h2 className="text-[15px] md:text-[17px] font-bold text-slate-900 tracking-tight">Activité récente</h2>
        </div>

        <div className="flex flex-col">
          {data.notifications.length > 0 ? (
            data.notifications.slice(0, 6).map((item, i) => {
              // Dynamic icon selection
              let Icon = Bell;
              let iconColor = "text-slate-400";
              const title = item.title?.toLowerCase() || "";
              
              if (title.includes("bulletin")) { Icon = File; iconColor = "text-blue-500"; }
              else if (title.includes("heures sup")) { 
                Icon = title.includes("valid") ? CheckCircle2 : Clock; 
                iconColor = title.includes("valid") ? "text-green-500" : "text-orange-500";
              }
              else if (title.includes("congé")) { Icon = CalendarIcon; iconColor = "text-blue-500"; }
              else if (title.includes("annoté")) { Icon = FileEdit; iconColor = "text-orange-500"; }
              else if (title.includes("prêt")) { Icon = File; iconColor = "text-blue-500"; }

              return (
                <div key={i} className="flex gap-4 items-start px-6 py-5 border-b border-slate-50 last:border-0 group">
                  <div className={`mt-0.5 ${iconColor}`}>
                    <Icon size={18} strokeWidth={2.5} />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[14px] md:text-[15px] font-semibold text-slate-900 tracking-tight">
                      {item.title} — {item.message}
                    </span>
                    <span className="text-[11px] md:text-[12px] font-medium text-slate-400 tracking-tight">
                      {item.createdAt ? format(new Date(item.createdAt), "d MMM. yyyy · HH'h'mm", { locale: fr }) : '—'}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-8 text-center text-slate-400 text-sm italic">Aucune activité récente</div>
          )}
        </div>
      </div>
    </div>
  </div>
);
}

