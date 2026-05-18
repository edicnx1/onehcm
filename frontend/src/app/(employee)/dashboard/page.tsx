'use client';

import React from 'react';
import { 
  Clock, 
  Calendar, 
  FileText, 
  ClipboardList, 
  Eye, 
  Download, 
  Plus, 
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Send
} from 'lucide-react';

/* ─── Components ─────────────────────────────────────────────────────────── */

interface SummaryCardProps {
  icon: React.ElementType;
  title: string;
  count: string;
  subtitle: string;
}

const SummaryCard = ({ icon: Icon, title, count, subtitle }: SummaryCardProps) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-col gap-4">
    <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-blue-50 text-blue-600`}>
      <Icon size={20} />
    </div>
    <div className="flex flex-col gap-1">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <div className="flex items-baseline gap-2">
        <h3 className="text-2xl font-bold text-slate-900">{count}</h3>
      </div>
      <p className={`text-xs font-medium ${subtitle.includes('Nouveau') || subtitle.includes('approuvé') || subtitle.includes('annoté') ? 'text-green-600' : 'text-blue-600'}`}>
        {subtitle}
      </p>
    </div>
  </div>
);

interface ProgressBarProps {
  label: string;
  current: number;
  total: number;
  color?: "blue" | "green";
}

const ProgressBar = ({ label, current, total, color = "blue" }: ProgressBarProps) => {
  const percentage = (current / total) * 100;
  const barColor = color === "green" ? "bg-green-500" : "bg-blue-500";
  
  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="flex justify-between items-baseline">
        <span className="text-xs font-semibold text-slate-700">{label}</span>
        <div className="flex items-baseline gap-0.5">
          <span className="text-sm font-bold text-slate-900">{current}j</span>
          <span className="text-[10px] text-slate-400">/{total}j</span>
        </div>
      </div>
      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
        <div 
          className={`h-full ${barColor} rounded-full`} 
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

/* ─── Main Page ───────────────────────────────────────────────────────────── */

export default function EmployeeDashboard() {
  return (
    <div className="flex flex-col gap-8 p-8 max-w-[1400px] mx-auto bg-[#f8fafc] min-h-screen">
      {/* Title */}
      <h1 className="text-2xl font-bold text-slate-900">Tableau de bord</h1>

      {/* Row 1: Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <SummaryCard 
          icon={Clock} 
          title="Heures supplémentaires" 
          count="1" 
          subtitle="Nouvelle déclaration" 
        />
        <SummaryCard 
          icon={Calendar} 
          title="Demandes de congés" 
          count="2" 
          subtitle="1 annoté par le chef de secteur" 
        />
        <SummaryCard 
          icon={FileText} 
          title="Bulletins de paie" 
          count="1" 
          subtitle="Nouveau - 20/12/2025" 
        />
        <SummaryCard 
          icon={ClipboardList} 
          title="Demandes en cours" 
          count="2" 
          subtitle="1 approuvé" 
        />
      </div>

      {/* Row 2: Middle Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Heures supplémentaires List */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-900">Heures supplémentaires</h2>
            <button className="text-[10px] font-semibold text-blue-600 flex items-center gap-1 uppercase tracking-wider">
              Tout voir <ChevronRight size={12} />
            </button>
          </div>
          
          <div className="flex flex-col gap-4">
            {[
              { date: "26-27 nov. 2025", hours: "4h", status: "Déclarer aujourd'hui", statusColor: "text-blue-500" },
              { date: "20-22 nov. 2025", hours: "6h", status: "Annoté - En attente RH", statusColor: "text-orange-500" },
              { date: "18-19 nov. 2025", hours: "4h", status: "Validé par la RH", statusColor: "text-green-500" }
            ].map((item, i) => (
              <div key={i} className="flex justify-between items-center py-2 border-b border-slate-50 last:border-0">
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-800">{item.date} · {item.hours}</span>
                  <span className={`text-[11px] font-medium ${item.statusColor}`}>{item.status}</span>
                </div>
                <button className="px-4 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors">
                  Consulter
                </button>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-4 border-t border-slate-50">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[11px] font-medium text-slate-500">Heures validées ce mois</span>
              <span className="text-xs font-bold text-slate-900">8h / 20h</span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 rounded-full" style={{ width: '40%' }} />
            </div>
          </div>
        </div>

        {/* Congés Summary (Titled Heures sup in mockup) */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-900">Heures supplémentaires</h2>
            <button className="text-[10px] font-semibold text-blue-600 flex items-center gap-1 uppercase tracking-wider">
              Tout voir <ChevronRight size={12} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100">
              <ProgressBar label="Congés annuels" current={18} total={30} color="green" />
            </div>
            <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100">
              <ProgressBar label="Maladie" current={12} total={15} color="green" />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {[
              { range: "23 déc.-3 jan. 2026 - 10j", status: "Chef annoté - En attente RH", tag: "En traitement" },
              { range: "15-19 déc. 2025 - 5j", status: "En attente RH", tag: "En traitement" }
            ].map((item, i) => (
              <div key={i} className="flex justify-between items-center py-1">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-slate-800">{item.range}</span>
                  <span className="text-[10px] font-medium text-orange-500">{item.status}</span>
                </div>
                <span className="px-2 py-0.5 bg-orange-100 text-orange-600 rounded text-[9px] font-bold uppercase">
                  {item.tag}
                </span>
              </div>
            ))}
          </div>

          <button className="mt-4 w-full bg-[#173F7A] text-white py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-900/10 hover:bg-[#0d2456] transition-all">
            <Plus size={16} />
            Nouvelle demande de congé
          </button>
        </div>
      </div>

      {/* Row 3: Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bulletins de paie */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-900">Bulletins de paie</h2>
            <button className="text-[10px] font-semibold text-blue-600 flex items-center gap-1 uppercase tracking-wider">
              Tout voir <ChevronRight size={12} />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {[
              { month: "Novembre 2025 - N° 994834", status: "Disponible - Net à payer : 277 330 F", amount: "277 330 F" },
              { month: "Octobre 2025 - N° 994201", net: "Net à payer : 277 330 F" },
              { month: "Septembre 2025 - N° 993580", net: "Net à payer : 282 100 F" }
            ].map((item, i) => (
              <div key={i} className="flex justify-between items-center py-3 border-b border-slate-50 last:border-0">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-slate-800">{item.month}</span>
                  <span className="text-[10px] font-medium text-blue-500">{item.status || item.net}</span>
                </div>
                <div className="flex gap-4 text-blue-400">
                  <Eye size={14} className="cursor-pointer hover:text-blue-600" />
                  <Download size={14} className="cursor-pointer hover:text-blue-600" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mes demandes */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-900">Mes demandes</h2>
            <button className="text-[10px] font-semibold text-blue-600 flex items-center gap-1 uppercase tracking-wider">
              Tout voir <ChevronRight size={12} />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {[
              { title: "Demande de prêt interne", code: "DEM-003 - 200 000 F - Oct. 2025", tag: "En traitement", tagColor: "bg-orange-100 text-orange-600" },
              { title: "Autorisation retenue salaire", code: "DEM-002 - 50 000 F/mois - Nov. 2025", tag: "Soumise", tagColor: "bg-blue-100 text-blue-600" },
              { title: "Demande de prêt interne", code: "DEM-001 - 300 000 F - Nov. 2025", tag: "Soumise", tagColor: "bg-blue-100 text-blue-600" }
            ].map((item, i) => (
              <div key={i} className="flex justify-between items-center py-3 border-b border-slate-50 last:border-0">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-slate-800">{item.title}</span>
                  <span className="text-[10px] font-medium text-slate-400">{item.code}</span>
                </div>
                <span className={`px-2 py-0.5 ${item.tagColor} rounded text-[9px] font-bold uppercase whitespace-nowrap`}>
                  {item.tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 4: Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <Clock size={16} className="text-slate-900" />
          <h2 className="text-sm font-bold text-slate-900">Activité récente</h2>
        </div>

        <div className="flex flex-col gap-6 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[1px] before:bg-slate-100">
          {[
            { icon: Send, title: "Nouveau bulletin de paie disponible — Nov. 2025 - 277 330 F", subtitle: "Aujourd'hui · 00h00", color: "text-blue-500", bgColor: "bg-blue-50" },
            { icon: CheckCircle2, title: "Nouvelle déclaration heures sup reçue — 26-27 nov. · 4h", subtitle: "Aujourd'hui · 07h55", color: "text-green-500", bgColor: "bg-green-50" },
            { icon: AlertCircle, title: "Demande de congé soumise — 15-19 déc. · 5 jours", subtitle: "20 nov. 2025 · 14h30", color: "text-orange-500", bgColor: "bg-orange-50" },
            { icon: AlertCircle, title: "Chef a annoté votre demande — 23 déc.-3 jan.", subtitle: "19 nov. 2025 · 11h30", color: "text-orange-500", bgColor: "bg-orange-50" },
            { icon: AlertCircle, title: "Heures sup validées par le RH — 18-19 nov. · 4h", subtitle: "19 nov. 2025 · 10h20", color: "text-orange-500", bgColor: "bg-orange-50" },
            { icon: AlertCircle, title: "Demande prêt soumise — DEM-001 · 300 000 F", subtitle: "05 nov. 2025 · 09h00", color: "text-orange-500", bgColor: "bg-orange-50" }
          ].map((item, i) => (
            <div key={i} className="flex gap-4 items-start relative z-10">
              <div className={`w-6 h-6 rounded-full ${item.bgColor} ${item.color} flex items-center justify-center border-4 border-white shrink-0`}>
                <item.icon size={10} />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-slate-800">{item.title}</span>
                <span className="text-[11px] font-medium text-slate-400">{item.subtitle}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
