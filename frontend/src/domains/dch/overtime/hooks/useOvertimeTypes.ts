import { useQuery } from '@tanstack/react-query';
import { chefSecteurApi } from '../services/overtime.service';
import type { OvertimeTypeOption } from '../types/heures-supplementaires.types';

export function useOvertimeTypes() {
  return useQuery<OvertimeTypeOption[]>({
    queryKey: ['chef-secteur', 'overtime-types'],
    queryFn: async () => {
      const res = await chefSecteurApi.getV1ChefSecteurOvertimeTypes();
      return (res.data as unknown as OvertimeTypeOption[]) ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
}
