import { useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { virementService } from '../services/virement.service';
import type { VirementBatch } from '../types/virement.types';

const MOIS_FR = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

export const ANNEES_VIREMENT = Array.from({ length: 61 }, (_, i) => 1990 + i);

const ITEMS_PER_PAGE = 10;

export function useVirements() {
  const today = new Date();
  const [monthIdx, setMonthIdx] = useState(today.getMonth());
  const [year, setYearState] = useState(today.getFullYear());
  const [openDropdownIdx, setOpenDropdownIdx] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const {
    data: allVirements = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery<VirementBatch[]>({
    queryKey: ['dfc', 'virements'],
    queryFn: () => virementService.getVirements(),
    staleTime: 60 * 1000,
  });

  const filteredVirements = useMemo(() => {
    const label = `${MOIS_FR[monthIdx]} ${year}`;
    return allVirements.filter((v) => v.period_label === label);
  }, [allVirements, monthIdx, year]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredVirements.length / ITEMS_PER_PAGE)
  );

  const paginatedVirements = useMemo(
    () =>
      filteredVirements.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
      ),
    [filteredVirements, currentPage]
  );

  const previousMonth = useCallback(() => {
    if (monthIdx === 0) {
      setMonthIdx(11);
      setYearState((y) => y - 1);
    } else {
      setMonthIdx(monthIdx - 1);
    }
    setCurrentPage(1);
  }, [monthIdx]);

  const nextMonth = useCallback(() => {
    if (monthIdx === 11) {
      setMonthIdx(0);
      setYearState((y) => y + 1);
    } else {
      setMonthIdx(monthIdx + 1);
    }
    setCurrentPage(1);
  }, [monthIdx]);

  const setYear = useCallback((y: number) => {
    setYearState(y);
    setCurrentPage(1);
  }, []);

  const toggleDropdown = useCallback((idx: number) => {
    setOpenDropdownIdx((prev) => (prev === idx ? null : idx));
  }, []);

  const closeDropdown = useCallback(() => setOpenDropdownIdx(null), []);

  return {
    virements: paginatedVirements,
    monthLabel: MOIS_FR[monthIdx],
    year,
    setYear,
    openDropdownIdx,
    currentPage,
    totalPages,
    previousMonth,
    nextMonth,
    setCurrentPage,
    toggleDropdown,
    closeDropdown,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  };
}
