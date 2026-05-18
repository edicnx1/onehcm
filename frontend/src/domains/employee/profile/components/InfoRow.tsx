import { Pencil } from 'lucide-react';

interface InfoRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  editable?: boolean;
}

export default function InfoRow({ icon, label, value, editable }: InfoRowProps) {
  return (
    <div className="flex items-center justify-between group">
      <div className="flex items-center gap-3">
        <div className="text-slate-400">
          {icon}
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{label}</span>
          <span className="text-sm font-medium text-slate-700">{value}</span>
        </div>
      </div>
      {editable && (
        <button 
          type="button"
          title={`Modifier ${label}`}
          className="p-1 text-slate-300 group-hover:text-[#173F7A] transition-colors"
        >
          <Pencil size={14} />
        </button>
      )}
    </div>
  );
}
