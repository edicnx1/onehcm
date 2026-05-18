import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { getChefDeSecteurEspaceManager } from '@/domains/shared/api/generated/chef-secteur/chef-de-secteur-espace-manager/chef-de-secteur-espace-manager';

export const chefSecteurLeaveApi = getChefDeSecteurEspaceManager(axiosInstance);

export async function postLeaveComment(id: number, content: string): Promise<void> {
  await chefSecteurLeaveApi.postV1ChefSecteurLeavesIdComments(id, { content });
}
