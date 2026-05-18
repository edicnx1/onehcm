/**
 * Domaine Employé | Sous-domaine Mes Demandes
 * Types pour le système de gestion des demandes
 */

export type RequestStatus = 'Soumise' | 'En traitement' | 'Approuvée' | 'Validée' | 'Rejetée';

export interface UnifiedRequest {
  id: string;
  n: string;
  type: string;
  category: string;
  date: string;
  amount: string;
  status: RequestStatus;
  amountColor?: string;
  originalType: 'LEAVE' | 'OVERTIME' | 'LOAN';
}

export interface CasiLoanRequest {
  montantDevis: number;
  date: string;
  unite?: string;
  nbMois?: number;
  justification?: string;
}
