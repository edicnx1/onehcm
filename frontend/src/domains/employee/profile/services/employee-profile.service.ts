/**
 * Domaine EmployÃ© | Sous-domaine Profil
 * Service pour gÃ©rer les appels API du profil employÃ©
 */

import { getPortailAgentMonDossier } from '@/domains/shared/api/generated/employee/portail-agent-mon-dossier/portail-agent-mon-dossier';
import { axiosInstance as backendClient } from '@/domains/shared/api/axios-instance';
import type { EmployeeProfile, UpdateProfileRequest } from '../types';

/**
 * Service pour gÃ©rer le profil de l'employÃ© connectÃ©
 */
class EmployeeProfileService {
  /**
   * RÃ©cupÃ¨re le profil complet de l'employÃ© connectÃ©
   * Combine les informations de /v1/auth/me (infos gÃ©nÃ©rales) et /v1/me/profile (dÃ©tails personnels)
   */
  async getMyProfile(): Promise<EmployeeProfile> {
    try {
      const api = getPortailAgentMonDossier(backendClient);
      
      // Récupère les infos depuis /v1/me/profile
      const response = await api.getMyProfile();
      const rawData = (response.data as unknown) as Record<string, unknown>;
      
      console.log('DEBUG [EmployeeProfileService] Raw profile data from API:', rawData);
      
      // Mappe les données du backend vers notre type EmployeeProfile
      // avec des alias pour la compatibilité UI
      const profile = {
        ...(rawData as Record<string, unknown>),
        id: String(rawData.id || ''),
        email: (rawData.email as string) || '',
        firstName: (rawData.prenom as string) || '',
        lastName: (rawData.nom as string) || '',
        avatar: (typeof rawData.photoProfileUrl === 'string' && (rawData.photoProfileUrl.startsWith('http') || rawData.photoProfileUrl.startsWith('/'))) ? rawData.photoProfileUrl : null,
        // Fallbacks pour les libellés si nécessaire
        agence: (rawData.agence as string) || `Agence ${rawData.agenceId || ''}`,
      } as unknown as EmployeeProfile;
      
      return profile;
    } catch (error) {
      console.error('Erreur lors de la récupération du profil:', error);
      throw new Error('Impossible de récupérer le profil de l\'employé');
    }
  }

  /**
   * Met Ã  jour les coordonnÃ©es personnelles de l'employÃ© connectÃ©
   * Route: PATCH /v1/me/profile
   */
  async updateMyProfile(data: UpdateProfileRequest): Promise<void> {
    try {
      const api = getPortailAgentMonDossier(backendClient);
      await api.updateMyProfile(data);
    } catch (error) {
      console.error('Erreur lors de la mise Ã  jour du profil:', error);
      throw new Error('Impossible de mettre Ã  jour le profil');
    }
  }
}

// Instance unique du service
export const employeeProfileService = new EmployeeProfileService();

// Export de la classe pour les tests
export { EmployeeProfileService };

