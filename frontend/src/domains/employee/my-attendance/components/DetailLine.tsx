interface DetailLineProps {
  label: string;
  value: string;
}

export default function DetailLine({ label, value }: DetailLineProps) {
  return (
    <div className="flex items-center text-[14px]">
      <span className="text-slate-900 font-semibold">{label} : {value}</span>
    </div>
  );
}
