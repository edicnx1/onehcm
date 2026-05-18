'use client';

import React from 'react';
import { Eye } from 'lucide-react';
import { Badge } from '@/design-system/components/atoms/Badge/Badge';

interface RequestCardProps {
  type: string;
  period?: string;
  status: string;
  statusLabel: string;
  dateRequest: string;
  motif: string;
}

export const RequestCard: React.FC<RequestCardProps> = ({
  type,
  period,
  statusLabel,
  dateRequest,
  motif,
}) => {
  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-100 mb-6">
      {/* Card Header */}
      <div className="bg-[#173F7A] p-3 flex justify-between items-center">
        <span className="text-white text-xs font-bold">{type}</span>
        <Eye size={16} className="text-white cursor-pointer opacity-80 hover:opacity-100" />
      </div>

      {/* Card Content */}
      <div className="p-4 space-y-3">
        <div className="flex justify-between items-start text-[11px]">
          <span className="font-bold text-slate-800">Période</span>
          <span className="text-slate-500">{period}</span>
        </div>

        <div className="flex justify-between items-center text-[11px]">
          <span className="font-bold text-slate-800">Statut</span>
          <Badge className="bg-orange-50 text-orange-400 border-none text-[9px] px-2 py-0 h-4 font-bold shadow-none">
            {statusLabel}
          </Badge>
        </div>

        <div className="flex justify-between items-center text-[11px]">
          <span className="font-bold text-slate-800">Date de la demande</span>
          <span className="text-slate-500">{dateRequest}</span>
        </div>

        <div className="flex justify-between items-center text-[11px]">
          <span className="font-bold text-slate-800">Motif</span>
          <span className="text-slate-500">{motif}</span>
        </div>
      </div>
    </div>
  );
};
