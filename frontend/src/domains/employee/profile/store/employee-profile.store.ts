/**
 * Domaine Employé | Sous-domaine Profil
 * Store Zustand pour l'état du profil employé
 */

import { create } from 'zustand';
import { employeeProfileService } from '../services';
import type { EmployeeProfile, UpdateProfileRequest } from '../types';

interface EmployeeProfileStore {
  // État
  profile: EmployeeProfile | null;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchProfile: () => Promise<void>;
  updateProfile: (data: UpdateProfileRequest) => Promise<void>;
  setProfile: (profile: EmployeeProfile) => void;
  clearProfile: () => void;
  clearError: () => void;
}

/**
 * Store Zustand pour gérer l'état du profil employé
 * Utilise le service pour les appels API
 */
export const useEmployeeProfileStore = create<EmployeeProfileStore>((set) => ({
  profile: null,
  isLoading: false,
  error: null,

  /**
   * Récupère le profil depuis l'API
   */
  fetchProfile: async () => {
    set({ isLoading: true, error: null });
    try {
      const profile = await employeeProfileService.getMyProfile();
      set({ profile, isLoading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      set({ error: errorMessage, isLoading: false });
    }
  },

  /**
   * Met à jour le profil via l'API
   */
  updateProfile: async (data: UpdateProfileRequest) => {
    set({ isLoading: true, error: null });
    try {
      await employeeProfileService.updateMyProfile(data);
      
      // Recharge le profil après mise à jour
      const profile = await employeeProfileService.getMyProfile();
      set({ profile, isLoading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      set({ error: errorMessage, isLoading: false });
      throw error;
    }
  },

  /**
   * Met à jour le profil dans le store (sans appel API)
   */
  setProfile: (profile: EmployeeProfile) => {
    set({ profile });
  },

  /**
   * Efface le profil du store
   */
  clearProfile: () => {
    set({ profile: null });
  },

  /**
   * Efface le message d'erreur
   */
  clearError: () => {
    set({ error: null });
  },
}));
