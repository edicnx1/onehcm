import { Button } from '@/design-system/components/atoms/Button/Button';
import { DialogContent, DialogDescription, DialogTitle } from '@/design-system/components/atoms/Dialog/Dialog';

interface AttendanceDetailModalProps {
  day: number;
  month: string;
  year: number;
  type?: 'supp' | 'anomalie';
}

export default function AttendanceDetailModal({ day, month, year, type = 'supp' }: AttendanceDetailModalProps) {
  const isAnomalie = type === 'anomalie';
  const accentColor = isAnomalie ? '#FF0000' : '#FF8A00';

  return (
    <DialogContent className="w-[92vw] max-w-[320px] rounded-2xl p-0 overflow-hidden border-none shadow-2xl bg-white [&>button]:hidden">
      <div className="p-6 pb-8 space-y-6">
        <div className="space-y-4">
          <p className="text-[12px] font-bold" style={{ color: accentColor }}>
            {day} {month} {year} – {isAnomalie ? 'Anomalie détectée' : 'Heures supplémentaires'}
          </p>
          <DialogTitle className="text-lg font-bold text-slate-900">
            Détails
          </DialogTitle>
          <DialogDescription className="sr-only">
            Détails de présence pour le {day} {month} {year}
          </DialogDescription>
        </div>
        
        <div className="space-y-4 pl-10">
          {isAnomalie ? (
            <>
              <div className="bg-red-50 p-3 rounded-xl border border-red-100 mb-2">
                <p className="text-red-700 text-[10px] font-medium leading-relaxed">
                  Aucun pointage d&apos;entrée ou de sortie n&apos;a été détecté pour cette journée.
                </p>
              </div>
              <DetailLine label="Type" value="Absence injustifiée" />
              <DetailLine label="Durée théorique" value="8h00" />
            </>
          ) : (
            <>
              <DetailLine label="Entrée" value="07h45" />
              <DetailLine label="Sortie" value="17h30" />
              <DetailLine label="Pause" value="1h00" />
              <DetailLine label="Heures travaillées" value="8h45" />
            </>
          )}
          
          <div className="flex items-center gap-2 pt-0.5">
             <span className="text-[16px]">✅</span>
             <span className="text-slate-900 font-semibold text-[14px]">
               Statut : {isAnomalie ? 'À justifier' : 'Validé'}
             </span>
          </div>

          <div className="pt-1">
             <p className="text-slate-900 font-semibold text-[14px]">
               {isAnomalie ? 'Retenue estimée :' : 'Impact paie estimé :'} {isAnomalie ? '-12 500 FCFA' : '+4 500 FCFA'}
             </p>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button className="bg-[#173F7A] hover:bg-[#102a52] text-white text-[11px] font-bold h-10 px-6 rounded-xl shadow-lg border-none outline-none">
            {isAnomalie ? 'Justifier l\'absence' : 'Voir le RIA complet'}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

function DetailLine({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex items-center text-[14px]">
      <span className="text-slate-900 font-semibold">{label} : {value}</span>
    </div>
  );
}
