export interface StatusBadgeStyle {
  background: string;
  color: string;
  dot: string;
}

interface StatusBadgeProps {
  label: string;
  badgeStyle: StatusBadgeStyle;
}

export function StatusBadge({ label, badgeStyle }: StatusBadgeProps) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        background: badgeStyle.background,
        color: badgeStyle.color,
        padding: '0.3rem 0.75rem',
        borderRadius: '20px',
        fontSize: '0.75rem',
        fontWeight: '600',
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          background: badgeStyle.dot,
          flexShrink: 0,
        }}
      />
      {label}
    </span>
  );
}
