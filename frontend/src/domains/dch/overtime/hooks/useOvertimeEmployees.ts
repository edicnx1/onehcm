import { useQuery } from '@tanstack/react-query';
import { chefSecteurApi } from '../services/overtime.service';
import type { EmployeeOption } from '../types/heures-supplementaires.types';

export function useOvertimeEmployees() {
  return useQuery<EmployeeOption[]>({
    queryKey: ['chef-secteur', 'employees'],
    queryFn: async () => {
      const res = await chefSecteurApi.getV1ChefSecteurEmployees();
      const raw = (res.data as unknown as Record<string, unknown>[]) ?? [];
      return raw.map((item): EmployeeOption => ({
        id: item.id as number,
        nom: (item.familyname ?? item.nom ?? '') as string,
        prenom: (item.firstname ?? item.prenom ?? '') as string,
        matricule: item.matricule as string | undefined,
        workUnit: item.workunitid as string | undefined,
      }));
    },
    staleTime: 5 * 60 * 1000,
  });
}
