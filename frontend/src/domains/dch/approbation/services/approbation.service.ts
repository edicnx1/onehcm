import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getCorrespondantRhModuleRh } from '@/domains/shared/api/generated/core-rh/correspondant-rh-module-rh/correspondant-rh-module-rh';
import type {
  ApprobationOvertimeRaw,
  ApprobationLeaveRaw,
} from '../types/approbation.types';

const rhApi = getCorrespondantRhModuleRh(axiosInstance);

export async function fetchOvertimePending(): Promise<ApprobationOvertimeRaw[]> {
  const res = await rhApi.getV1RhOvertimePending();
  return (res.data as unknown as ApprobationOvertimeRaw[]) ?? [];
}

export async function fetchLeavesPending(): Promise<ApprobationLeaveRaw[]> {
  const res = await rhApi.getV1RhLeavesPending();
  return (res.data as unknown as ApprobationLeaveRaw[]) ?? [];
}

export async function fetchOvertimeById(id: number): Promise<ApprobationOvertimeRaw> {
  const list = await fetchOvertimePending();
  const found = list.find((o) => o.id === id);
  if (!found) throw new Error(`Déclaration HS #${id} introuvable`);
  return found;
}

export async function fetchLeaveById(id: number): Promise<ApprobationLeaveRaw> {
  const list = await fetchLeavesPending();
  const found = list.find((l) => l.id === id);
  if (!found) throw new Error(`Demande de congé #${id} introuvable`);
  return found;
}

export async function validateOvertime(id: number): Promise<void> {
  await rhApi.patchV1RhOvertimeIdValidate(id);
}

export async function rejectOvertime(id: number, motif: string): Promise<void> {
  await rhApi.patchV1RhOvertimeIdReject(id, { motif });
}

export async function correctOvertime(
  id: number,
  heuresCorrigees: number,
  motif: string,
  heuresSignalees?: number,
): Promise<void> {
  await rhApi.patchV1RhOvertimeIdCorrect(id, { heuresSignalees, heuresCorrigees, motif });
}

export async function validateLeave(id: number): Promise<void> {
  await rhApi.patchV1RhLeavesIdValidate(id);
}

export async function rejectLeave(id: number, motif: string): Promise<void> {
  await rhApi.patchV1RhLeavesIdReject(id, { motif });
}

export async function downloadLeaveAttachment(
  id: number,
  filename: string,
): Promise<void> {
  const res = await rhApi.getV1RhLeavesIdAttachment(id, { responseType: 'blob' });
  const url = URL.createObjectURL(res.data as unknown as Blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
