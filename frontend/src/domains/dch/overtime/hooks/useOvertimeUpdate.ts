import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateOvertime } from '../services/overtime.service';
import type { FormDeclarationHS } from '../types/heures-supplementaires.types';

export function useOvertimeUpdate(id: number, onSuccess?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (form: FormDeclarationHS) => updateOvertime(id, form),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['chef-secteur', 'overtime', id] }),
        queryClient.invalidateQueries({ queryKey: ['chef-secteur', 'overtime'] }),
      ]);
      onSuccess?.();
    },
  });
}
