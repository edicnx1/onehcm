'use client';

import React from 'react';
import { ChevronRight } from 'lucide-react';

interface CategoryItemProps {
  label: string;
}

export const CategoryItem: React.FC<CategoryItemProps> = ({ label }) => {
  return (
    <div 
      className="py-4 border-b border-slate-50 last:border-0 cursor-pointer hover:bg-slate-50 transition-colors group flex justify-between items-center"
      onClick={() => alert(`Ouverture du formulaire pour : ${label}`)}
    >
      <span className="text-[10px] font-black text-slate-800 uppercase tracking-tight group-hover:text-[#173F7A]">
        {label}
      </span>
      <ChevronRight size={14} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
};
