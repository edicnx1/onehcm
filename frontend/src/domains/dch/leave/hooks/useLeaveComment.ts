import { useMutation } from '@tanstack/react-query';
import { postLeaveComment } from '../services/leave.service';

export function useLeaveComment(leaveId: number) {
  return useMutation({
    mutationFn: (content: string) => postLeaveComment(leaveId, content),
  });
}
