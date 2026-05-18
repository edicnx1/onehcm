interface HistoryItemProps {
  label: string;
  amount: string;
  status: 'download' | 'validated' | 'pending';
}

export default function HistoryItem({ label, amount, status }: HistoryItemProps) {
  return (
    <div className="flex justify-between items-center text-[11px] group">
      <div className="flex items-center gap-2">
        <span className="text-slate-400">•</span>
        <span className="text-slate-600">
          {label} - {amount}
        </span>
      </div>
      {status === 'download' && (
        <button className="text-indigo-600 font-medium hover:underline">
          Télécharger
        </button>
      )}
      {status === 'validated' && (
        <span className="text-emerald-500 font-medium">Validé</span>
      )}
      {status === 'pending' && (
        <span className="text-orange-400 font-medium">En attente</span>
      )}
    </div>
  );
}
