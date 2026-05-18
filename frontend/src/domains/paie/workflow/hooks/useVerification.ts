import { useState } from 'react';

export function useVerification() {
  const [openDropdownIdx, setOpenDropdownIdx] = useState<number | null>(null);

  const toggleDropdown = (idx: number) => {
    setOpenDropdownIdx(openDropdownIdx === idx ? null : idx);
  };

  const closeDropdown = () => {
    setOpenDropdownIdx(null);
  };

  return {
    openDropdownIdx,
    toggleDropdown,
    closeDropdown,
  };
}
