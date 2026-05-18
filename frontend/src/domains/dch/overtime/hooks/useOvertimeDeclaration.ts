import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { chefSecteurApi } from '../services/overtime.service';
import { useOvertimeEmployees } from './useOvertimeEmployees';
import type {
  OvertimeTypeOption,
  FormDeclarationHS,
} from '../types/heures-supplementaires.types';

function toHHmm(time: string): string {
  return time.slice(0, 5);
}

export function useOvertimeDeclaration(onSuccess?: () => void) {
  const queryClient = useQueryClient();

  const { data: employees = [], isLoading: isLoadingEmployees } = useOvertimeEmployees();

  const { data: overtimeTypes = [], isLoading: isLoadingTypes } = useQuery<OvertimeTypeOption[]>({
    queryKey: ['chef-secteur', 'overtime-types'],
    queryFn: async () => {
      const res = await chefSecteurApi.getV1ChefSecteurOvertimeTypes();
      return (res.data as unknown as OvertimeTypeOption[]) ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });

  const mutation = useMutation({
    mutationFn: (form: FormDeclarationHS) => {
      const payload = {
        employeeId: form.employeeId ?? undefined,
        workDate: form.workDate,
        startTime: toHHmm(form.startTime),
        endTime: toHHmm(form.endTime),
        rateCode: form.rateCode || null,
        motif: form.motif || null,
      };
      return chefSecteurApi.postV1ChefSecteurOvertime(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chef-secteur', 'overtime'] });
      onSuccess?.();
    },
  });

  const apiErrorMessage = mutation.isError && axios.isAxiosError(mutation.error)
    ? (mutation.error.response?.data as Record<string, unknown>)?.message
      ?? (mutation.error.response?.data as Record<string, unknown>)?.detail
      ?? (mutation.error.response?.data as Record<string, unknown>)?.title
      ?? null
    : null;

  return {
    employees,
    isLoadingEmployees,
    overtimeTypes,
    isLoadingTypes,
    mutation,
    apiErrorMessage,
  };
}
