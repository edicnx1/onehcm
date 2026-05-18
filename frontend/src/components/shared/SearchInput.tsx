'use client';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  iconPosition?: 'left' | 'right';
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Chercher...',
  className,
  iconPosition = 'left',
}: SearchInputProps) {
  return (
    <div className={cn('relative', className)}>
      <Search
        size={14}
        className={cn(
          'absolute top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none',
          iconPosition === 'left' ? 'left-3' : 'right-3',
        )}
      />
      <Input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'text-[0.85rem] border-[#e2e8f0] text-[#1a2340] h-[34px]',
          iconPosition === 'left' ? 'pl-9' : 'pr-9',
        )}
      />
    </div>
  );
}
