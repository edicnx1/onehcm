import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { getChefDeSecteurEspaceManager } from '@/domains/shared/api/generated/chef-secteur/chef-de-secteur-espace-manager/chef-de-secteur-espace-manager';
import type { FormDeclarationHS } from '../types/heures-supplementaires.types';

export const chefSecteurApi = getChefDeSecteurEspaceManager(axiosInstance);

// TODO: remplacer par l'appel réel quand la route PUT /v1/chef-secteur/overtime/{id} sera disponible
export async function updateOvertime(id: number, _form: FormDeclarationHS): Promise<void> {
  await axiosInstance.put(`/v1/chef-secteur/overtime/${id}`, _form);
}
