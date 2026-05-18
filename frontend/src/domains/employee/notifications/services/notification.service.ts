import { axiosInstance } from '@/domains/shared/api/axios-instance';
import { Notification } from '../types';

/**
 * Service pour gérer les notifications via l'API
 */
export const notificationService = {
  /**
   * Récupère la liste des notifications
   */
  getNotifications: async (unreadOnly?: boolean): Promise<Notification[]> => {
    const response = await axiosInstance.get('/v1/notifications', {
      params: { unreadOnly }
    });
    // Si l'API renvoie { data: [...] }
    return response.data.data || response.data;
  },

  /**
   * Marque une notification comme lue
   */
  markAsRead: async (id: string): Promise<void> => {
    await axiosInstance.patch(`/v1/notifications/${id}/read`);
  },

  /**
   * Marque toutes les notifications comme lues
   */
  markAllAsRead: async (): Promise<void> => {
    await axiosInstance.post('/v1/notifications/read-all');
  },

  /**
   * Envoie un email de test
   */
  sendTestEmail: async (): Promise<void> => {
    await axiosInstance.post('/v1/notifications/test-email');
  }
};
