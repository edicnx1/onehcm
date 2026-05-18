import { useQuery } from '@tanstack/react-query';
import { chefSecteurLeaveApi } from '../services/leave.service';
import type { DemandeCongeApi } from '../types/conges.types';
import { normalizeLeave } from './useLeaveDetail';

export function useLeaveList() {
  return useQuery<DemandeCongeApi[]>({
    queryKey: ['chef-secteur', 'leaves'],
    queryFn: async () => {
      const res = await chefSecteurLeaveApi.getV1ChefSecteurLeaves();
      const raw = (res.data as unknown as Record<string, unknown>[]) ?? [];
      return raw.map(normalizeLeave);
    },
    staleTime: 60 * 1000,
  });
}
