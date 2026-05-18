'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const ITEM_CLS =
  'focus:bg-slate-100 focus:text-slate-900 data-[state=checked]:text-[#173F7A] data-[state=checked]:font-semibold focus:data-[state=checked]:text-slate-900';

export interface AppSelectOption {
  value: string;
  label: string;
}

interface AppSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: AppSelectOption[];
  label?: string;
  triggerClassName?: string;
  placeholder?: string;
  onReset?: () => void;
}

export function AppSelect({
  value,
  onValueChange,
  options,
  label,
  triggerClassName,
  placeholder,
}: AppSelectProps) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
      {label && (
        <span style={{ fontSize: '0.7rem', fontWeight: '600', color: '#6b7a99' }}>
          {label}
        </span>
      )}
      <Select value={value} onValueChange={onValueChange} onOpenChange={setOpen}>
        <SelectTrigger
          className={cn(
            'h-[34px] border-[#e2e8f0] bg-white text-[#1a2340] font-semibold text-[0.85rem]',
            '[&_svg:last-child]:transition-transform [&_svg:last-child]:duration-200',
            !open && '[&_svg:last-child]:-rotate-90',
            triggerClassName,
          )}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent
          position="popper"
          className="bg-white border border-[#e8edf5] shadow-lg rounded-md z-[9999]"
        >
          {options.map((opt) => (
            <SelectItem key={opt.value} className={ITEM_CLS} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
