import { useQuery, useQueryClient } from '@tanstack/react-query';
import { chefSecteurLeaveApi } from '../services/leave.service';
import type {
  DemandeCongeApi,
  HistoriqueCongeApi,
  CommentConge,
} from '../types/conges.types';

// Normalise les champs quelle que soit la casse renvoyée par le backend
// (minuscules sur la liste, camelCase sur le détail).
export function normalizeLeave(raw: Record<string, unknown>): DemandeCongeApi {
  const str = (v: unknown) => (v != null ? String(v) : null);
  const num = (v: unknown) => (v != null ? Number(v) : null);

  return {
    id: num(raw.id ?? raw.Id) as number,
    employeeid: num(raw.employeeid ?? raw.employeeId ?? raw.EmployeeId) as number,
    employeename:
      str(raw.employeename ?? raw.employeeName ?? raw.EmployeeName) ?? '',
    employeeposition:
      str(raw.employeeposition ?? raw.employeePosition ?? raw.poste) ?? null,
    employeeservice:
      str(raw.employeeservice ?? raw.employeeService ?? raw.service) ?? null,
    absencetype:
      str(
        raw.absencetype ?? raw.absenceType ?? raw.AbsenceType ?? raw.type ?? raw.Type
      ) ?? '',
    startdate: str(raw.startdate ?? raw.startDate ?? raw.StartDate) ?? '',
    enddate:   str(raw.enddate   ?? raw.endDate   ?? raw.EndDate)   ?? '',
    duration: num(raw.duration ?? raw.Duration ?? raw.dayscount ?? raw.daysCount),
    durationouvrables: num(
      raw.durationouvrables ?? raw.durationOuvrables ?? raw.durationOuvrable
    ),
    status: str(raw.status ?? raw.Status) ?? '',
    motif: str(raw.motif ?? raw.Motif),
    commentaire: str(raw.commentaire ?? raw.Commentaire),
    soldedisponible: null,
    soldetotal: null,
    congesprisannee: null,
    attachmentname:
      str(raw.attachmentname ?? raw.attachmentName ?? raw.pieceJointe) ?? null,
    attachmentid: str(raw.attachmentid ?? raw.attachmentId) ?? null,
    historique:
      ((raw.historique ?? raw.Historique) as HistoriqueCongeApi[] | null) ?? null,
    comments:
      ((raw.comments ?? raw.Comments) as CommentConge[] | null) ?? null,
  };
}

// Fusionne les données détail avec un item de liste (source de vérité pour
// les champs que le endpoint détail ne renvoie pas toujours).
function merge(detail: DemandeCongeApi, base: DemandeCongeApi): DemandeCongeApi {
  return {
    ...base,
    ...detail,
    absencetype:  detail.absencetype  || base.absencetype  || '',
    startdate:    detail.startdate    || base.startdate    || '',
    enddate:      detail.enddate      || base.enddate      || '',
    employeename: detail.employeename || base.employeename || '',
  };
}

export function useLeaveDetail(id: number) {
  const queryClient = useQueryClient();

  return useQuery<DemandeCongeApi>({
    queryKey: ['chef-secteur', 'leaves', id],
    queryFn: async () => {
      // 1. Appel du endpoint détail
      const res = await chefSecteurLeaveApi.getV1ChefSecteurLeavesId(id);
      const detail = normalizeLeave(res.data as unknown as Record<string, unknown>);

      // 2. Si les champs clés sont présents → pas besoin de la liste
      if (detail.absencetype && detail.startdate) return detail;

      // 3. Chercher dans le cache de la liste (navigation normale)
      const cached = queryClient
        .getQueryData<DemandeCongeApi[]>(['chef-secteur', 'leaves'])
        ?.find((d) => d.id === id);

      if (cached) return merge(detail, cached);

      // 4. Cache vide (rafraîchissement page) → fetch la liste pour compléter
      const listRes = await chefSecteurLeaveApi.getV1ChefSecteurLeaves();
      const rawList = (listRes.data as unknown as Record<string, unknown>[]) ?? [];
      const listItem = rawList.find((item) => Number(item.id) === id);

      if (listItem) {
        const normalizedItem = normalizeLeave(listItem);
        // Mettre la liste en cache pour éviter un re-fetch si l'utilisateur revient
        queryClient.setQueryData(
          ['chef-secteur', 'leaves'],
          rawList.map(normalizeLeave)
        );
        return merge(detail, normalizedItem);
      }

      return detail;
    },
    enabled: !isNaN(id),
    staleTime: 60 * 1000,
  });
}
