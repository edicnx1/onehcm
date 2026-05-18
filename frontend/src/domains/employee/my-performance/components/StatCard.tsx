interface StatCardProps {
  title: string;
  value: string;
  extra?: string;
  trend?: string;
  trendColor?: string;
  highlight?: string;
}

export default function StatCard({ title, value, extra, trend, highlight }: StatCardProps) {
  return (
    <div className="border border-slate-100 shadow-sm rounded-xl bg-white overflow-hidden">
      {/* Card Header */}
      <div className="px-3 py-1.5">
        <p className="text-[9px] text-[#94a3b8] font-medium leading-none whitespace-nowrap overflow-hidden text-ellipsis">{title}</p>
      </div>
      <div className="h-[1px] bg-slate-50 w-full" />
      
      {/* Card Body */}
      <div className="px-3 pt-1 pb-1.5">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[18px] font-black text-slate-800 tracking-tight leading-none">{value}</h2>
          {extra && <span className="text-[10px] text-[#94a3b8] font-medium leading-none">{extra}</span>}
          {highlight && <span className="text-[10px] text-[#4f46e5] font-black leading-none">{highlight}</span>}
        </div>
        {trend && !highlight && (
          <div className="mt-0.5">
            <span className={`text-[#10b981] text-[9px] font-medium leading-none`}>{trend}</span>
          </div>
        )}
      </div>
    </div>
  );
}
