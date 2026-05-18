/**
 * Type d'une notification
 */
export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'system';
  isRead: boolean;
  createdAt: string;
  category?: string;
  link?: string;
}

/**
 * Réponse de l'API pour les notifications
 */
export interface NotificationsResponse {
  data: Notification[];
  total: number;
}
