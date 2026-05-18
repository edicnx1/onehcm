'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getNotifications } from '@/domains/shared/api/generated/system/notifications/notifications';
import type { AppNotification } from '@/domains/shared/api/generated/system/model';

const api = getNotifications(axiosInstance);
const POLL_INTERVAL_MS = 60_000;

export function useNotifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading]         = useState(false);
  const timerRef  = useRef<NodeJS.Timeout | null>(null);
  /* Stoppe le polling si le endpoint est inaccessible (401/403) */
  const blocked   = useRef(false);

  const fetchNotifications = useCallback(async () => {
    if (blocked.current) return;
    try {
      const res = await api.getMyNotifications();
      const data = res.data;
      setNotifications(Array.isArray(data) ? data : []);
    } catch {
      /* Silencieux — les notifications sont non-critiques.
         L'intercepteur axios gère déjà le refresh du token.
         Un 401 persistant indique un accès non autorisé → on arrête
         le polling pour éviter le bruit console répété.            */
      blocked.current = true;
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    setIsLoading(true);
    void fetchNotifications().finally(() => setIsLoading(false));

    timerRef.current = setInterval(() => void fetchNotifications(), POLL_INTERVAL_MS);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [fetchNotifications]);

  const markRead = async (id: number) => {
    try {
      await api.markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n)
      );
    } catch { /* silencieux */ }
  };

  const markAllRead = async () => {
    try {
      await api.markAllNotificationsAsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
      );
    } catch { /* silencieux */ }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return { notifications, unreadCount, isLoading, markRead, markAllRead, refetch: fetchNotifications };
}

/* ── Utilitaire : temps relatif ──────────────────────────────── */
export function fmtRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return '';
  try {
    const diff    = Date.now() - new Date(dateStr).getTime();
    const minutes = Math.floor(diff / 60_000);
    if (minutes < 1) return 'À l\'instant';
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}j`;
  } catch { return ''; }
}
