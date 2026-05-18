import { create } from 'zustand';
import { Notification } from '../types';
import { notificationService } from '../services/notification.service';

interface NotificationState {
  notifications: Notification[];
  isLoading: boolean;
  error: string | null;
  unreadCount: number;

  fetchNotifications: (unreadOnly?: boolean) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  sendTestEmail: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  isLoading: false,
  error: null,
  unreadCount: 0,

  fetchNotifications: async (unreadOnly?: boolean) => {
    set({ isLoading: true, error: null });
    try {
      const data = await notificationService.getNotifications(unreadOnly);
      set((state) => ({ 
        notifications: data, 
        unreadCount: unreadOnly ? state.unreadCount : data.filter(n => !n.isRead).length,
        isLoading: false 
      }));
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Erreur inconnue';
      set({ error: errMsg, isLoading: false });
    }
  },

  markAsRead: async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      const updatedNotifications = get().notifications.map(n => 
        n.id === id ? { ...n, isRead: true } : n
      );
      set({ 
        notifications: updatedNotifications,
        unreadCount: updatedNotifications.filter(n => !n.isRead).length
      });
    } catch (err) {
      console.error('Erreur lors du marquage comme lu:', err);
    }
  },

  markAllAsRead: async () => {
    try {
      await notificationService.markAllAsRead();
      const updatedNotifications = get().notifications.map(n => ({ ...n, isRead: true }));
      set({ 
        notifications: updatedNotifications,
        unreadCount: 0
      });
    } catch (err) {
      console.error('Erreur lors du marquage de toutes comme lues:', err);
    }
  },

  sendTestEmail: async () => {
    try {
      await notificationService.sendTestEmail();
    } catch (err) {
      console.error('Erreur lors de l\'envoi de l\'email de test:', err);
      throw err;
    }
  }
}));
