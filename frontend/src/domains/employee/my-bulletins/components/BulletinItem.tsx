'use client';

import React from 'react';
import { FileText } from 'lucide-react';

interface BulletinItemProps {
  numero: string;
  dateEdition: string;
}

export const BulletinItem: React.FC<BulletinItemProps> = ({ numero, dateEdition }) => {
  return (
    <div className="flex items-center justify-between py-4 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors cursor-pointer group">
      <div className="flex items-center gap-4">
        {/* PDF Icon Placeholder */}
        <div className="relative flex-shrink-0">
          <div className="w-8 h-10 bg-white border border-slate-200 rounded shadow-sm flex flex-col items-center justify-center overflow-hidden">
             <div className="absolute top-0 left-0 right-0 h-1/3 bg-red-600 flex items-center justify-center">
                <span className="text-[6px] font-bold text-white uppercase">PDF</span>
             </div>
             <FileText size={14} className="text-red-600 mt-2" />
          </div>
        </div>
        
        <span className="text-[10px] font-bold text-slate-700 uppercase tracking-tight">
          BULLETIN DE PAIE N°{numero}
        </span>
      </div>
      
      <span className="text-[10px] font-medium text-slate-400">
        {dateEdition}
      </span>
    </div>
  );
};
