import { useQuery } from '@tanstack/react-query';
import { fetchOvertimeById } from '../services/approbation.service';
import type { ApprobationOvertimeRaw } from '../types/approbation.types';

export function useApprobationOvertimeDetail(id: number) {
  return useQuery<ApprobationOvertimeRaw>({
    queryKey: ['dch', 'approbation', 'overtime', id],
    queryFn: () => fetchOvertimeById(id),
    enabled: !isNaN(id),
    staleTime: 60 * 1000,
  });
}
