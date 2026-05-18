import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { APP_CONFIG } from '@/config/app.config';
import { getAuthentification } from '@/domains/shared/api/generated/auth/authentification/authentification';
import {
  getAccessToken,
  getAccessTokenExpiresAt,
  setAccessToken,
} from '@/domains/shared/auth/services/authToken.service';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';

function hasSessionCookie(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((c) => c.trim().startsWith('has_session=1'));
}

function makeRefreshClient() {
  return axios.create({
    baseURL: APP_CONFIG.api.baseUrl,
    withCredentials: true,
  });
}

/**
 * Gère deux cas :
 * 1. Token absent au montage → tentative de restauration silencieuse via /v1/auth/refresh
 *    (nécessite que le cookie has_session soit présent, ce qui indique une session active).
 * 2. Token présent mais expirant dans < 60s → refresh proactif.
 *
 * Si le refresh échoue en 401 → déconnexion + redirection /login.
 */
export function useAuthRefresh() {
  const router = useRouter();
  const { logout } = useAuthStore();

  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    const silentRefresh = async (): Promise<boolean> => {
      try {
        const refreshClient = makeRefreshClient();
        const auth = getAuthentification(refreshClient);
        const res = await auth.postV1AuthRefresh();
        const data = (res as unknown as { data?: { accessToken?: string; expiresIn?: number } }).data;
        if (data?.accessToken) {
          setAccessToken(data.accessToken, data.expiresIn);
          return true;
        }
        return false;
      } catch {
        return false;
      }
    };

    const checkAndRefreshToken = async () => {
      const expiresAt = getAccessTokenExpiresAt();

      /* ── Cas 1 : aucun token en mémoire ─────────────────────────────────
         Peut arriver après un rechargement de page. On tente de restaurer
         la session via le cookie refresh_token HttpOnly. */
      if (!expiresAt || !getAccessToken()) {
        if (!hasSessionCookie()) return; // Pas de session → rien à faire

        const ok = await silentRefresh();
        if (!ok) {
          // Refresh échoué → session invalide, on nettoie
          logout();
          router.push('/login');
        }
        return;
      }

      /* ── Cas 2 : token présent → refresh proactif avant expiration ──── */
      const timeUntilExpiry = expiresAt - Date.now();
      const THRESHOLD_MS = 60_000;

      if (timeUntilExpiry < THRESHOLD_MS && timeUntilExpiry > 0) {
        await silentRefresh();
      }
    };

    // Vérification immédiate au montage, puis toutes les 30s
    void checkAndRefreshToken();
    intervalId = setInterval(() => void checkAndRefreshToken(), 30_000);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [logout, router]);
}
