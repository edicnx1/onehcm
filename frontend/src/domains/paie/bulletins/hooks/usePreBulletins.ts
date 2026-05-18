import { useState } from 'react';

export function usePreBulletins(totalRows: number = 10) {
  const [openDropdownIdx, setOpenDropdownIdx] = useState<number | null>(null);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);

  const toggleAll = () => {
    if (selectedRows.length === totalRows) {
      setSelectedRows([]);
    } else {
      setSelectedRows(Array.from({ length: totalRows }, (_, i) => i));
    }
  };

  const toggleRow = (idx: number) => {
    if (selectedRows.includes(idx)) {
      setSelectedRows(selectedRows.filter((i) => i !== idx));
    } else {
      setSelectedRows([...selectedRows, idx]);
    }
  };

  const toggleDropdown = (idx: number) => {
    setOpenDropdownIdx(openDropdownIdx === idx ? null : idx);
  };

  const closeDropdown = () => {
    setOpenDropdownIdx(null);
  };

  const isAllSelected = selectedRows.length === totalRows;

  return {
    openDropdownIdx,
    selectedRows,
    isAllSelected,
    toggleAll,
    toggleRow,
    toggleDropdown,
    closeDropdown,
  };
}
