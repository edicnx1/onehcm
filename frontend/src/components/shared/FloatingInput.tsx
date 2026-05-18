'use client';

/* ── FloatingInput ──────────────────────────────────────────────────
   Label flottant : centré au repos, monte au-dessus de la bordure
   à la mise au point ou quand le champ a une valeur.
   Utilise le pattern Tailwind "peer" (input placeholder=" ").
──────────────────────────────────────────────────────────────────── */

interface FloatingInputProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  type?: string;
  disabled?: boolean;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  icon?: React.ReactNode;
}

const inputBase = [
  'block px-3 pb-2.5 pt-5 w-full text-sm text-slate-900',
  'bg-transparent rounded-lg border border-slate-300',
  'appearance-none focus:outline-none focus:ring-0 focus:border-[#1a3a6b]',
  'disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
  'peer transition-colors duration-150',
].join(' ');

const labelBase = [
  'inline-flex items-center gap-1',
  'absolute text-sm text-slate-400 duration-200 transform',
  /* état flottant (valeur présente) */
  '-translate-y-4 scale-75 top-2 z-10 origin-[0]',
  'bg-white px-1.5',
  /* retour au centre quand vide */
  'peer-placeholder-shown:scale-100',
  'peer-placeholder-shown:-translate-y-1/2',
  'peer-placeholder-shown:top-1/2',
  /* focus → monte */
  'peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4',
  'peer-focus:text-[#1a3a6b] peer-focus:px-1.5',
  'start-2.5',
  'pointer-events-none select-none',
].join(' ');

export function FloatingInput({
  label, value, onChange, required, type = 'text', disabled, multiline, rows = 3, icon,
}: FloatingInputProps) {
  const shared = {
    value,
    disabled,
    placeholder: ' ',
    required,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  };

  return (
    <div className="relative mb-4">
      {multiline ? (
        <textarea {...shared} rows={rows} className={inputBase} />
      ) : (
        <input type={type} {...shared} className={inputBase} />
      )}
      <label className={labelBase}>
        {icon}
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
    </div>
  );
}

/* ── FloatingSelect ─────────────────────────────────────────────────
   Même pattern mais pour un <select> natif.
   Le label est positionné via état React (pas peer) car <select>
   ne supporte pas placeholder=" " de façon native.
──────────────────────────────────────────────────────────────────── */

interface FloatingSelectOption { value: string; label: string; }

interface FloatingSelectProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: FloatingSelectOption[];
  required?: boolean;
  disabled?: boolean;
}

export function FloatingSelect({
  label, value, onChange, options, required, disabled,
}: FloatingSelectProps) {
  const hasValue = value !== '';

  const labelClass = [
    'inline-flex items-center gap-1',
    'absolute text-sm duration-200 transform z-10 bg-white px-1.5',
    'origin-[0] start-2.5 pointer-events-none select-none',
    hasValue
      ? 'top-2 -translate-y-4 scale-75 text-slate-400'
      : 'top-1/2 -translate-y-1/2 scale-100 text-slate-400',
  ].join(' ');

  return (
    <div className="relative mb-4">
      <select
        value={value}
        disabled={disabled}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className={[
          'block px-3 pb-2.5 pt-5 w-full text-sm rounded-lg border border-slate-300',
          'bg-transparent appearance-none focus:outline-none focus:ring-0 focus:border-[#1a3a6b]',
          'disabled:bg-slate-50 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer',
          hasValue ? 'text-slate-900' : 'text-transparent',
        ].join(' ')}
        onFocus={(e) => (e.currentTarget.style.borderColor = '#1a3a6b')}
        onBlur={(e) => (e.currentTarget.style.borderColor = '')}
      >
        <option value="" disabled />
        {options.map((o) => (
          <option key={o.value} value={o.value} className="text-slate-900">{o.label}</option>
        ))}
      </select>

      <label className={labelClass}>
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>

      {/* Chevron */}
      <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
}
