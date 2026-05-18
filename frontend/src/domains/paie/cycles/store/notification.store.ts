import { PayrollNotification } from '@/domains/paie/cycles/types/payroll';
import { create } from 'zustand';

/**
 * Store pour les notifications
 */
interface NotificationState {
  notifications: PayrollNotification[];
  addNotification: (notification: PayrollNotification) => void;
  markAsRead: (notificationId: string) => void;
  removeNotification: (notificationId: string) => void;
  clearAll: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
    })),
  markAsRead: (notificationId) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    })),
  removeNotification: (notificationId) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== notificationId),
    })),
  clearAll: () => set({ notifications: [] }),
}));
