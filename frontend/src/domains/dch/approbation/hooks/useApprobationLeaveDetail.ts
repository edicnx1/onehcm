import { useQuery } from '@tanstack/react-query';
import { fetchLeaveById } from '../services/approbation.service';
import type { ApprobationLeaveRaw } from '../types/approbation.types';

export function useApprobationLeaveDetail(id: number) {
  return useQuery<ApprobationLeaveRaw>({
    queryKey: ['dch', 'approbation', 'conges', id],
    queryFn: () => fetchLeaveById(id),
    enabled: !isNaN(id),
    staleTime: 60 * 1000,
  });
}
