interface ProfileItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

export default function ProfileItem({ icon, label, value }: ProfileItemProps) {
  return (
    <div className="flex items-center gap-2.5 text-slate-600">
      <div className="text-slate-400">
        {icon}
      </div>
      <p className="text-[12px] font-normal leading-none text-slate-900">
        <span className="">{label} :</span> <span className="ml-0.5">{value}</span>
      </p>
    </div>
  );
}
