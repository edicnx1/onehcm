import { useQuery } from '@tanstack/react-query';
import { chefSecteurApi } from '../services/overtime.service';
import type { DeclarationHSApi } from '../types/heures-supplementaires.types';

export function useOvertimeDetail(id: number) {
  return useQuery<DeclarationHSApi>({
    queryKey: ['chef-secteur', 'overtime', id],
    queryFn: async () => {
      const res = await chefSecteurApi.getV1ChefSecteurOvertimeId(id);
      return res.data as unknown as DeclarationHSApi;
    },
    enabled: !isNaN(id),
    staleTime: 60 * 1000,
  });
}
