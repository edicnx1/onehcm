'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface NewRequestSubViewProps {
  onBack: () => void;
  onSelect: (type: string) => void;
}

export const NewRequestSubView: React.FC<NewRequestSubViewProps> = ({ onBack, onSelect }) => {
  const subCategories = [
    'Demande de modification de situation personnelle',
    'Demande de prêt interne',
    'Demande de pret casi à la demande',
    'Autorisation sur retenue de salaire',
    'Demande de résiliation de contrat',
    'Demande de réintégration',
  ];

  return (
    <div className="flex flex-col bg-white min-h-[400px] rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-right-4 duration-300">
      {/* Header */}
      <div 
        className="flex items-center gap-3 p-5 border-b border-slate-50 cursor-pointer hover:bg-slate-50 transition-colors"
        onClick={onBack}
      >
        <ArrowLeft size={18} className="text-slate-700" />
        <span className="text-base font-bold text-slate-800">Retour</span>
      </div>

      {/* List */}
      <div className="flex flex-col px-6 pb-6">
        {subCategories.map((sub, i) => (
          <div 
            key={i}
            className="py-6 border-b border-slate-100 last:border-0 cursor-pointer hover:bg-slate-50/80 transition-all group active:scale-[0.99]"
            onClick={() => onSelect(sub)}
          >
            <span className="text-[13px] font-semibold text-slate-800 tracking-tight leading-tight group-hover:text-[#173F7A]">
              {sub}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
