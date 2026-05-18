import { useMutation, useQueryClient } from '@tanstack/react-query';
import { validateLeave, rejectLeave, validateOvertime, correctOvertime } from '../services/approbation.service';

export function useApprobationLeaveActions(id: number) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    // setTimeout(0) prevents useSyncExternalStore from triggering a re-render
    // before the page's frozenLeave/actionFeedback local state is committed,
    // which would show the detail view with the new status instead of the result view.
    setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: ['dch', 'approbation'] });
    }, 0);
  };

  const validate = useMutation({
    mutationFn: () => validateLeave(id),
    onSuccess: invalidate,
  });

  const reject = useMutation({
    mutationFn: (motif: string) => rejectLeave(id, motif),
    onSuccess: invalidate,
  });

  return { validate, reject };
}

export function useApprobationOvertimeActions(id: number) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: ['dch', 'approbation'] });
    }, 0);
  };

  const validate = useMutation({
    mutationFn: () => validateOvertime(id),
    onSuccess: invalidate,
  });

  const correct = useMutation({
    mutationFn: ({
      heuresCorrigees,
      motif,
      heuresSignalees,
    }: {
      heuresCorrigees: number;
      motif: string;
      heuresSignalees?: number;
    }) => correctOvertime(id, heuresCorrigees, motif, heuresSignalees),
    onSuccess: invalidate,
  });

  return { validate, correct };
}
