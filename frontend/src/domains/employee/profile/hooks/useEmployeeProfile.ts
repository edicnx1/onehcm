/**
 * Domaine Employé | Sous-domaine Profil
 * Hook personnalisé pour gérer le profil employé
 */

'use client';

import { useEffect } from 'react';
import { useEmployeeProfileStore } from '../store/employee-profile.store';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import type { UpdateProfileRequest } from '../types';

/**
 * Hook pour utiliser le profil employé
 * Charge automatiquement le profil au montage du composant
 * 
 * @returns {Object} Profil, état de chargement, erreur et fonctions de mise à jour
 */
export const useEmployeeProfile = () => {
  const { isAuthenticated } = useAuthStore();

  // Initialisation une seule fois au montage du composant
  useEffect(() => {
    if (!isAuthenticated) return;
    const { profile, isLoading, fetchProfile } = useEmployeeProfileStore.getState();
    if (!profile && !isLoading) {
      fetchProfile();
    }
  }, [isAuthenticated]);

  // Souscription aux changements du store
  const store = useEmployeeProfileStore();
  const { profile, isLoading, error, updateProfile, clearError } = store;

  /**
   * Fonction pour mettre à jour les coordonnées personnelles
   */
  const handleUpdateProfile = async (data: UpdateProfileRequest) => {
    try {
      await updateProfile(data);
      return { success: true };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Erreur inconnue' };
    }
  };

  return {
    profile,
    isLoading,
    error,
    refetch: useEmployeeProfileStore.getState().fetchProfile,
    updateProfile: handleUpdateProfile,
    clearError,
  };
};
