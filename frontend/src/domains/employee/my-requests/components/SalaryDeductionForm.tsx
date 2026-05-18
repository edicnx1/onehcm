'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Input } from '@/design-system/components/atoms/Input/Input';
import { Label } from '@/design-system/components/atoms/Label/Label';
import { Checkbox } from '@/design-system/components/atoms/Checkbox/Checkbox';
import { Button } from '@/design-system/components/atoms/Button/Button';

interface SalaryDeductionFormProps {
  onBack: () => void;
}

export const SalaryDeductionForm: React.FC<SalaryDeductionFormProps> = ({ onBack }) => {
  const categories = [
    { label: 'Exécution', amount: '6 000 FCFA' },
    { label: 'Maîtrise sup', amount: '12 000 FCFA' },
    { label: 'Maîtrise', amount: '15 000 FCFA' },
    { label: 'Cadre', amount: '20 000 FCFA' },
    { label: 'Cadre sup', amount: '40 000 FCFA' },
    { label: 'Cadre directeur', amount: '60 000 FCFA' },
  ];

  return (
    <div className="flex flex-col bg-white min-h-screen animate-in fade-in slide-in-from-right-4 duration-300 pb-10">
      {/* Header */}
      <div 
        className="flex items-center gap-3 p-5 cursor-pointer hover:opacity-80 transition-opacity"
        onClick={onBack}
      >
        <ArrowLeft size={18} className="text-slate-700" />
        <span className="text-base font-semibold text-slate-800">Retour</span>
      </div>

      <div className="px-6 space-y-8">
        {/* Title */}
        <div className="text-center py-2">
          <h1 className="text-[15px] font-black underline uppercase tracking-tight text-slate-900 inline-block">
            AUTORISATION DE RETENUE SUR SALAIRE
          </h1>
        </div>

        {/* Form Fields */}
        <div className="space-y-5">
          <div className="space-y-2">
            <Label>Je soussigné (e)</Label>
            <Input className="h-11 rounded-lg border-slate-200" />
          </div>

          <div className="space-y-2">
            <Label>Matricule</Label>
            <Input className="h-11 rounded-lg border-slate-200" />
          </div>

          <div className="space-y-2">
            <Label>Fonction</Label>
            <Input className="h-11 rounded-lg border-slate-200" />
          </div>

          <div className="space-y-2">
            <Label>Unité</Label>
            <Input className="h-11 rounded-lg border-slate-200" />
          </div>
        </div>

        {/* Cotisation Section */}
        <div className="space-y-4">
          <p className="text-[11px] font-bold text-slate-800 leading-tight pr-4">
            Montant de cotisation par catégorie socio-professionnelle
          </p>

          <div className="space-y-3">
            {categories.map((cat, i) => (
              <div key={i} className="flex items-center justify-between py-1">
                <span className="text-[13px] font-bold text-slate-800">{cat.label}</span>
                <div className="flex items-center gap-6">
                  <Checkbox className="rounded-md h-6 w-6 border-slate-300" />
                  <span className="text-[13px] font-bold text-slate-800 min-w-[85px] text-right">
                    {cat.amount}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Note (NB) */}
        <div className="bg-slate-50/50 p-4 rounded-lg">
          <p className="text-[9.5px] leading-relaxed text-slate-600">
            <span className="font-black text-slate-900 uppercase">NB : </span>
            Ce prélèvement est directement exécuté sur les salaires des agents en CDI par le service paie soit, 
            une fois par semestre et ce, au profit du Comité d&apos;Actions Sociales et l&apos;Innovations (CASI) 
            de la Société d&apos;Energie et d&apos;Eau du GABON (SEEG), au titre de leur cotisation semestrielle.
          </p>
        </div>

        {/* Submit Button */}
        <Button className="w-full h-14 bg-[#173F7A] hover:bg-[#152e55] text-white font-bold text-base rounded-xl shadow-lg shadow-blue-900/10 active:scale-[0.98] transition-transform mt-8">
          Enregistrer
        </Button>
      </div>
    </div>
  );
};
