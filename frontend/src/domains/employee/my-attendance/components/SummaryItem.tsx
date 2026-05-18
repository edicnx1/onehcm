interface SummaryItemProps {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}

export default function SummaryItem({ icon, label, value }: SummaryItemProps) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <div className="w-4 flex justify-center">{icon}</div>
      <span className="text-slate-500 font-medium">{label} : <span className="text-slate-700 font-bold ml-1">{value}</span></span>
    </div>
  );
}
