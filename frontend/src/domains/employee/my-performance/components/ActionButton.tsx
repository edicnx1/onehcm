import { ArrowLeft } from 'lucide-react';

interface ActionButtonProps {
  label: string;
}

export default function ActionButton({ label }: ActionButtonProps) {
  return (
    <button className="flex items-center gap-1 lg:gap-1.5 px-1.5 py-1 lg:px-3 lg:py-1.5 bg-white rounded-xl shadow-[0_5px_15px_rgba(0,0,0,0.05)] whitespace-nowrap text-[8px] lg:text-[11px] font-medium text-[#173F7A] hover:bg-slate-50 transition-all border border-slate-50">
      <ArrowLeft className="text-[#173F7A] w-2.5 h-2.5 lg:w-3.5 lg:h-3.5" />
      {label}
    </button>
  );
}
