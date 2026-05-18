interface SummaryItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

export default function SummaryItem({ icon, label, value }: SummaryItemProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-5 h-5 rounded-md bg-slate-50 border border-slate-100 flex items-center justify-center shadow-sm">
        {icon}
      </div>
      <p className="text-[11px] font-bold text-slate-400">
        {label} : <span className="text-slate-900 ml-1">{value}</span>
      </p>
    </div>
  );
}
