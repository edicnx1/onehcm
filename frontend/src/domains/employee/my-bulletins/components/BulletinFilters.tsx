'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

interface BulletinFiltersProps {
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  selectedYear: number;
  onYearChange: (year: number) => void;
  months: string[];
}

export const BulletinFilters: React.FC<BulletinFiltersProps> = ({
  selectedMonth,
  onMonthChange,
  selectedYear,
  onYearChange,
  months
}) => {
  const years = [2025, 2024, 2023];

  return (
    <div className="flex items-center gap-6">
      <div className="flex flex-col gap-2">
        <label className="text-[11px] font-medium text-slate-900 ml-0.5">année</label>
        <div className="relative group">
          <select 
            value={selectedYear}
            onChange={(e) => onYearChange(parseInt(e.target.value))}
            className="bg-white border border-slate-300 rounded-md px-4 h-[38px] min-w-[100px] text-[13px] font-medium text-slate-700 pr-10 focus:outline-none cursor-pointer hover:border-slate-400 transition-colors appearance-none"
          >
            {years.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <ChevronDown size={14} className="text-slate-400" />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-[11px] font-medium text-slate-900 ml-0.5">mois</label>
        <div className="relative group">
          <select 
            value={selectedMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            className="bg-white border border-slate-300 rounded-md px-4 h-[38px] min-w-[140px] text-[13px] font-medium text-slate-700 pr-10 focus:outline-none cursor-pointer hover:border-slate-400 transition-colors appearance-none"
          >
            {months.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <ChevronDown size={14} className="text-slate-400" />
          </div>
        </div>
      </div>
    </div>
  );
};
