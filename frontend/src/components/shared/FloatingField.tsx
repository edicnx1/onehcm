'use client';

import React, { useState } from 'react';

interface FloatingFieldProps {
  label: string;
  value: string;
  type?: 'text' | 'date' | 'time' | 'textarea';
  focused?: boolean;
  children: React.ReactNode;
}

export function FloatingField({
  label,
  value,
  type = 'text',
  focused: externalFocused,
  children,
}: FloatingFieldProps) {
  const [internalFocused, setInternalFocused] = useState(false);
  const focused = externalFocused !== undefined ? externalFocused : internalFocused;

  // date/time inputs always show browser chrome — label always floated
  const isAlwaysFloated = type === 'date' || type === 'time';
  const isFloated = isAlwaysFloated || focused || Boolean(value);

  // textarea: resting label near top-left (line 1), not vertically centered
  const labelTop = isFloated ? 0 : type === 'textarea' ? '0.8rem' : '50%';
  const labelTransform = isFloated
    ? 'translateY(-50%)'
    : type === 'textarea'
    ? 'none'
    : 'translateY(-50%)';

  return (
    <div
      className="relative"
      onFocus={() => setInternalFocused(true)}
      onBlur={() => setInternalFocused(false)}
    >
      {children}
      <span
        style={{
          position: 'absolute',
          left: isFloated ? '0.625rem' : '0.75rem',
          top: labelTop,
          transform: labelTransform,
          background: isFloated ? '#fff' : 'transparent',
          padding: isFloated ? '0 0.25rem' : '0',
          fontSize: isFloated ? '0.7rem' : '0.875rem',
          fontWeight: '500',
          color: focused ? '#1a3a6b' : isFloated ? '#6b7a99' : '#94a3b8',
          lineHeight: 1,
          pointerEvents: 'none',
          transition: 'all 0.15s ease',
          zIndex: 10,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </span>
    </div>
  );
}
