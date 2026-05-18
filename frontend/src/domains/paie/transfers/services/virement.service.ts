import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { getDfcFichiersDeVirement } from '@/domains/shared/api/generated/dfc/dfc-fichiers-de-virement/dfc-fichiers-de-virement';
import type { VirementBatch } from '../types/virement.types';

const dfcApi = getDfcFichiersDeVirement(axiosInstance);

export const virementService = {
  async getVirements(): Promise<VirementBatch[]> {
    const res = await dfcApi.getV1DashboardDfcVirements();
    return (res.data as unknown as VirementBatch[]) ?? [];
  },

  async exportCsv(periodId: number): Promise<Blob> {
    const res = await axiosInstance.get('/v1/accounting/export', {
      params: { periodId },
      responseType: 'blob',
    });
    return res.data as Blob;
  },

  async previewXml(id: number): Promise<string> {
    const res = await dfcApi.getV1DashboardDfcVirementsIdDownload(id, {
      responseType: 'text',
    });
    return res.data as unknown as string;
  },

  async exportXml(id: number): Promise<Blob> {
    const res = await dfcApi.getV1DashboardDfcVirementsIdDownload(id, {
      responseType: 'blob',
    });
    return res.data as unknown as Blob;
  },
};
