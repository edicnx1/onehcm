interface EditItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  editable?: boolean;
  onEdit?: () => void;
}

export default function EditItem({ icon, label, value, editable, onEdit }: EditItemProps) {
  return (
    <div className="flex items-center justify-between group">
      <div className="flex items-center gap-2.5 text-slate-900">
        <div className="">
          {icon}
        </div>
        <p className="text-[12px] font-normal">
          <span className="">{label} :</span> <span className="ml-0.5">{value}</span>
        </p>
      </div>
      {editable && (
        <button 
          type="button"
          title={`Modifier ${label}`}
          onClick={onEdit}
          className="p-1 hover:bg-slate-50 rounded-full transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Top eraser part - Solid */}
            <path d="M21.05 6.21L17.79 2.95C17.51 2.67 17.06 2.67 16.78 2.95L14.94 4.79L19.21 9.06L21.05 7.22C21.33 6.94 21.33 6.49 21.05 6.21Z" fill="black"/>
            {/* Body part - Outline */}
            <path d="M3 17.25V21H6.75L17.81 9.94L14.06 6.19L3 17.25Z" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      )}
    </div>
  );
}
