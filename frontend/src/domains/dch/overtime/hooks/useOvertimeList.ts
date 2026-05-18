import { useQuery } from '@tanstack/react-query';
import { chefSecteurApi } from '../services/overtime.service';
import type { DeclarationHSApi } from '../types/heures-supplementaires.types';

export function useOvertimeList() {
  return useQuery<DeclarationHSApi[]>({
    queryKey: ['chef-secteur', 'overtime'],
    queryFn: async () => {
      const res = await chefSecteurApi.getV1ChefSecteurOvertime();
      return (res.data as unknown as DeclarationHSApi[]) ?? [];
    },
    staleTime: 60 * 1000,
  });
}
