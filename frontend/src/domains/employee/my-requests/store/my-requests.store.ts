/**
 * Domaine EmployÃ© | Sous-domaine Mes Demandes
 * Store Zustand pour l'Ã©tat des demandes
 */

import { create } from 'zustand';
import { myRequestsService } from '../services/my-requests.service';
import { UnifiedRequest, CasiLoanRequest } from '../types';

interface MyRequestsStore {
  requests: UnifiedRequest[];
  isLoading: boolean;
  error: string | null;

  fetchRequests: () => Promise<void>;
  submitLoan: (data: CasiLoanRequest) => Promise<boolean>;
}

export const useMyRequestsStore = create<MyRequestsStore>((set) => ({
  requests: [],
  isLoading: false,
  error: null,

  fetchRequests: async () => {
    set({ isLoading: true, error: null });
    try {
      const requests = await myRequestsService.getAllRequests();
      set({ requests, isLoading: false });
    } catch {
      set({ error: 'Erreur lors du chargement des demandes', isLoading: false });
    }
  },

  submitLoan: async (data: CasiLoanRequest) => {
    set({ isLoading: true });
    try {
      await myRequestsService.submitCasiLoan(data);
      // Refresh list
      const requests = await myRequestsService.getAllRequests();
      set({ requests, isLoading: false });
      return true;
    } catch {
      set({ error: 'Erreur lors de la soumission du prÃªt', isLoading: false });
      return false;
    }
  }
}));

