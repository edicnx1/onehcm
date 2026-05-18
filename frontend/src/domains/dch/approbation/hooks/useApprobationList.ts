import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchOvertimePending, fetchLeavesPending } from '../services/approbation.service';
import type { ApprobationItem } from '../types/approbation.types';

function formatHeures(h: number): string {
  const totalMin = Math.round(h * 60);
  const heures = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  return minutes === 0 ? `${heures}h` : `${heures}h ${minutes}min`;
}

export function useApprobationList() {
  const queryClient = useQueryClient();

  return useQuery<ApprobationItem[]>({
    queryKey: ['dch', 'approbation'],
    queryFn: async () => {
      const [overtimes, leaves] = await Promise.all([
        fetchOvertimePending(),
        fetchLeavesPending(),
      ]);

      // Pre-peupler le cache individuel pour chaque item
      overtimes.forEach((o) => {
        queryClient.setQueryData(['dch', 'approbation', 'overtime', o.id], o);
      });
      leaves.forEach((l) => {
        queryClient.setQueryData(['dch', 'approbation', 'conges', l.id], l);
      });

      const overtimeItems: ApprobationItem[] = overtimes.map((o) => ({
        id: o.id,
        type: 'HEURES_SUP',
        employeename: o.employeeName,
        detailprincipal: o.hours !== undefined
          ? `${formatHeures(o.hours)} HS déclarées (${o.rateCode})`
          : 'HS déclarées',
        date: o.workDate,
        status: o.status,
      }));

      const leaveItems: ApprobationItem[] = leaves.map((l) => ({
        id: l.id,
        type: 'AVIS_EVENEMENT',
        employeename: l.employee_name,
        detailprincipal: l.absence_type && l.days_count
          ? `${l.absence_type} — ${l.days_count} jour${l.days_count > 1 ? 's' : ''}`
          : l.absence_type ?? '—',
        date: l.start_date,
        status: l.status,
      }));

      return [...overtimeItems, ...leaveItems].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      );
    },
    staleTime: 60 * 1000,
  });
}
