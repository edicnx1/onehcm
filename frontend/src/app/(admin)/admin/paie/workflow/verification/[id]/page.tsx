'use client';

import React from 'react';
import { 
  ArrowLeft, 
  Paperclip
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card } from '@/design-system/components/atoms/Card/Card';
import { cn } from '@/lib/utils';

interface FieldData {
  label: string;
  value: string;
  highlight?: boolean;
}

export default function VerificationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const router = useRouter();
  
  // Deterministic mock selection for demo (even ID -> Leave, odd ID -> Overtime)
  const isOvertime = parseInt(id) % 2 !== 0;

  const mockLeave = {
    title: "Demande de Marie Ella",
    subtitle: "Congés annuels · 1-5 déc. 2025 · 5 jours · Service Technique",
    status: "Validé RH",
    sections: [
      {
        title: "Informations employé",
        fields: [
          { label: "Employé", value: "Jean Moussavou" },
          { label: "Poste", value: "Technicien réseau" },
          { label: "Solde disponible", value: "18j sur 30j", highlight: true },
          { label: "Congés pris en 2025", value: "12j" },
        ]
      },
      {
        title: "Détails de la demande",
        fields: [
          { label: "Type", value: "Congés annuels" },
          { label: "Période", value: "23 déc. – 3 jan. 2026" },
          { label: "Durée", value: "10 jours ouvrables" },
          { label: "Motif", value: "Fêtes de fin d'année" },
        ]
      }
    ],
    attachment: "Ma pièce joint.pdf",
    historyTitle: "Historique de congé",
    history: [
      { title: "Jean Moussavou", sub: "2025 : 12j pris · 18j restants", side: "Dernière absence : AOÛT 2025" },
      { title: "Jean Moussavou", sub: "2025 : 12j pris · 18j restants", side: "Dernière absence : AOÛT 2025" }
    ]
  };

  const mockOvertime = {
    title: "Déclaration — Jean Moussavou",
    subtitle: "",
    status: "Validé RH",
    sections: [
      {
        title: "Informations",
        fields: [
          { label: "Employé", value: "Jean Moussavou" },
          { label: "Matricule", value: "12345" },
          { label: "Service", value: "Exploitation" },
          { label: "Date de déclaration", value: "18/10/2025" },
        ]
      },
      {
        title: "Informations",
        fields: [
          { label: "Nombre d'heures", value: "6 heures" },
          { label: "Types d'heures", value: "Heures majorées de nuit" },
          { label: "Motif", value: "renfort" },
        ]
      }
    ],
    detailTitle: "Détail de la déclaration",
    details: [
      { date: "18 novembre 2025", time: "15H30 - 17H30" },
      { date: "18 novembre 2025", time: "15H30 - 17H30" }
    ]
  };

  const current = isOvertime ? mockOvertime : mockLeave;

  const Field = ({ label, value, highlight }: { label: string, value: string, highlight?: boolean }) => (
    <div className="flex flex-col gap-1.5 w-full">
      <label className="text-[12px] font-medium text-slate-400 ml-3 uppercase tracking-wider">{label}</label>
      <div className="h-[48px] px-4 bg-[#F1F5F9] rounded-lg flex items-center">
        <span className={cn("text-[14px] font-bold text-slate-500", highlight && "text-emerald-500")}>
          {value}
        </span>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6 p-8 bg-[#F8FAFC] min-h-screen font-sans">
      {/* Back Button */}
      <button 
        onClick={() => router.back()}
        className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors w-fit mb-2"
      >
        <ArrowLeft size={20} />
        <span className="text-[15px] font-bold">Retour</span>
      </button>

      {/* Header Card */}
      <Card className="p-8 shadow-sm border-none rounded-[12px] bg-white">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-[24px] font-bold text-slate-900 mb-1">{current.title}</h1>
            {current.subtitle && (
              <p className="text-[14px] font-medium text-slate-400">
                {current.subtitle}
              </p>
            )}
          </div>
          <div className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-[12px] font-bold flex items-center gap-1.5 border border-emerald-100">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
            {current.status}
          </div>
        </div>
      </Card>

      {/* Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {current.sections.map((section, sIdx) => (
          <Card key={sIdx} className="p-8 shadow-sm border-none rounded-[12px] bg-white">
            <h2 className="text-[16px] font-bold text-slate-800 mb-6 tracking-tight">{section.title}</h2>
            <div className="flex flex-col gap-5">
              {section.fields.map((f: FieldData, fIdx: number) => (
                <Field key={fIdx} label={f.label} value={f.value} highlight={f.highlight} />
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* Conditionally render Leave Attachment or Overtime Details */}
      {isOvertime ? (
        <Card className="p-8 shadow-sm border-none rounded-[12px] bg-white">
          <h2 className="text-[16px] font-bold text-slate-800 mb-6 tracking-tight">Détail de la déclaration</h2>
          <div className="flex flex-col divide-y divide-slate-100">
            {(current as typeof mockOvertime).details.map((item, idx) => (
              <div key={idx} className="py-5 flex flex-col gap-1 first:pt-0 last:pb-0">
                <h3 className="text-[16px] font-bold text-slate-500">{item.date}</h3>
                <p className="text-[13px] font-medium text-slate-400 uppercase">{item.time}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <>
          <Card className="p-8 shadow-sm border-none rounded-[12px] bg-white">
            <h2 className="text-[16px] font-bold text-slate-800 mb-6 tracking-tight">Pièce joint</h2>
            <div className="h-[64px] border border-slate-100 rounded-lg flex items-center px-6 gap-3 group cursor-pointer hover:bg-slate-50 transition-colors">
              <Paperclip size={18} className="text-slate-400 group-hover:text-slate-600" />
              <span className="text-[14px] font-bold text-slate-500">{(current as typeof mockLeave).attachment}</span>
            </div>
          </Card>

          <Card className="p-8 shadow-sm border-none rounded-[12px] bg-white">
            <h2 className="text-[16px] font-bold text-slate-800 mb-6 tracking-tight">{(current as typeof mockLeave).historyTitle}</h2>
            <div className="flex flex-col divide-y divide-slate-100">
              {(current as typeof mockLeave).history.map((item, idx) => (
                <div key={idx} className="py-5 flex justify-between items-center first:pt-0 last:pb-0">
                  <div className="flex flex-col gap-1">
                    <h3 className="text-[14px] font-bold text-slate-500">{item.title}</h3>
                    <p className="text-[12px] font-medium text-slate-400">{item.sub}</p>
                  </div>
                  <div className="text-[12px] font-bold text-slate-500">
                    {item.side}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
