import { Calendar, Clock } from 'lucide-react';

interface MiniKpiCardProps {
  icon: React.ReactNode;
  title: string;
  value?: string;
  subtitle?: string;
  type?: string;
  date?: string;
  status?: string;
  color: string;
}

export default function MiniKpiCard({ icon, title, value, subtitle, type, date, status, color }: MiniKpiCardProps) {
  return (
    <div className="flex-shrink-0 w-[240px] md:w-auto bg-white p-4 rounded-[20px] shadow-sm border border-slate-50 relative">
      {/* Top-right icon or status */}
      <div className="absolute top-3 right-4">
        {status ? (
          <span className="text-[10px] text-[#4ade80] font-medium">{status}</span>
        ) : (
          <div className="text-slate-300">
            {color === 'emerald' ? <Calendar size={12} /> : <Clock size={12} />}
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-3">
        {/* Left Icon Box */}
        <div className={`p-3 rounded-[14px] flex-shrink-0 ${color === 'emerald' ? 'bg-[#eef9f2]' : color === 'blue' ? 'bg-[#eff6ff]' : 'bg-[#eef2ff]'}`}>
          {icon}
        </div>
        
        {/* Text Content */}
        <div className="flex flex-col min-w-0">
          <p className="text-[9px] text-[#94a3b8] font-medium leading-tight mb-0.5 whitespace-nowrap overflow-hidden text-ellipsis">{title}</p>
          
          {value ? (
            <>
              <div className="flex items-baseline gap-1 mt-0.5">
                <h3 className={`font-black text-lg truncate ${color === 'emerald' ? 'text-[#10b981]' : 'text-[#173F7A]'}`}>
                  {value}
                </h3>
                {color !== 'emerald' && subtitle && (
                  <span className="text-[8.5px] text-[#4f46e5] font-bold">{subtitle}</span>
                )}
              </div>
              {color === 'emerald' && subtitle && (
                <p className="text-[8.5px] text-[#10b981]/50 font-bold truncate">{subtitle}</p>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-0.5">
              <p className="text-[9px] text-[#60a5fa] truncate">
                Type : <span className="font-bold text-[#3b82f6]">{type}</span>
              </p>
              <p className="text-[9px] text-[#93c5fd] truncate">Date : {date}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
