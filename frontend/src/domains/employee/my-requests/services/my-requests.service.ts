/**
 * Domaine Employé | Sous-domaine Mes Demandes
 * Service pour agréger les différentes demandes de l'agent
 */

import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { getPortailAgentMonDossier } from '@/domains/shared/api/generated/employee/portail-agent-mon-dossier/portail-agent-mon-dossier';
import { UnifiedRequest, RequestStatus, CasiLoanRequest } from '../types';
import { format } from 'date-fns';

interface RawItem {
  id?: string | number;
  status?: string;
  startDate?: string;
  absenceType?: string;
  daysCount?: number;
  workDate?: string;
  motif?: string;
  hours?: number;
  date?: string;
  montantDevis?: number;
  dateDemande?: string;
  createdAt?: string;
}

class MyRequestsService {
  /**
   * Récupère toutes les demandes de prêts CASI
   */
  async getAllRequests(): Promise<UnifiedRequest[]> {
    try {
      const profileApi = getPortailAgentMonDossier(axiosInstance);

      // Appel de la seule route autorisée
      const loansRes = await profileApi.getV1CasiMyLoans();

      const unified: UnifiedRequest[] = [];

      // Mapping des Prêts CASI
      if (Array.isArray(loansRes.data)) {
        (loansRes.data as unknown as RawItem[]).forEach((item) => {
          const dateVal = item.dateDemande || item.date || item.createdAt;
          unified.push({
            id: `LN-${item.id}`,
            n: `PRT-${item.id}`,
            type: 'Demande prêt CASI',
            category: 'Prêt Social',
            date: dateVal ? format(new Date(dateVal), 'dd/MM/yyyy') : '-',
            amount: `${item.montantDevis?.toLocaleString()} FCFA`,
            status: this.mapStatus(item.status),
            originalType: 'LOAN'
          });
        });
      }

      return unified.sort((a, b) => b.id.localeCompare(a.id));
    } catch (error) {
      console.error('Erreur getAllRequests:', error);
      return []; // Retourne une liste vide en cas d'erreur
    }
  }

  /**
   * Soumet une nouvelle demande de prêt CASI
   */
  async submitCasiLoan(data: CasiLoanRequest): Promise<void> {
    const profileApi = getPortailAgentMonDossier(axiosInstance);
    // Note: L'API attend CreateCasiLoanRequest { montantDevis, date, nbMois, justification }
    await profileApi.postV1CasiLoans({
      montantDevis: data.montantDevis,
      date: data.date,
      nbMois: data.nbMois,
      justification: data.justification
    } as unknown as Parameters<typeof profileApi.postV1CasiLoans>[0]);
  }

  private mapStatus(backendStatus: string | undefined): RequestStatus {
    switch (backendStatus?.toLowerCase()) {
      case 'approved': case 'approuvée': return 'Approuvée';
      case 'pending': case 'soumise': return 'Soumise';
      case 'processing': case 'en traitement': case 'en_attente': return 'En traitement';
      case 'rejected': case 'rejetée': return 'Rejetée';
      default: return 'Soumise';
    }
  }
}

export const myRequestsService = new MyRequestsService();
