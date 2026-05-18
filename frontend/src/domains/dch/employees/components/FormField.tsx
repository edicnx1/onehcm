import { ChevronRight, Calendar } from 'lucide-react';

interface FormFieldProps {
  label: React.ReactNode;
  id: string;
  hasChevron?: boolean;
  hasCalendar?: boolean;
  type?: string;
}

export function FormField({
  label,
  id,
  hasChevron = false,
  hasCalendar = false,
  type = 'text',
}: FormFieldProps) {
  return (
    <div
      key={id}
      className="ep-form-field floating-field"
      style={{ marginBottom: '1.5rem', position: 'relative' }}
    >
      <input
        id={id}
        type={type}
        placeholder=" "
        className="ep-form-input floating-input"
        style={{
          width: '100%',
          padding: '0.75rem 1rem',
          border: '1px solid #d0d7e8',
          borderRadius: '6px',
          fontSize: '0.85rem',
          outline: 'none',
          color: '#1a2340',
        }}
      />
      <label
        htmlFor={id}
        className="floating-label"
        style={{
          position: 'absolute',
          left: '1rem',
          top: '50%',
          transform: 'translateY(-50%)',
          fontSize: '0.85rem',
          color: '#9aaccc',
          pointerEvents: 'none',
          transition: 'all 0.2s',
        }}
      >
        {label}
      </label>
      {hasChevron && (
        <ChevronRight
          size={16}
          color="#9aaccc"
          style={{
            position: 'absolute',
            right: '1rem',
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
          }}
        />
      )}
      {hasCalendar && (
        <Calendar
          size={16}
          color="#9aaccc"
          style={{
            position: 'absolute',
            right: '1rem',
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
}
