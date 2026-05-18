import axios from 'axios';
import { APP_CONFIG } from '@/config/app.config';
import { getAccessToken, setAccessToken } from '@/domains/shared/auth/services/authToken.service';

/**
 * Instance Axios partagée pour toute l'application.
 * Configure la baseURL et active l'envoi des cookies (Refresh Token).
 */
export const axiosInstance = axios.create({
  baseURL: APP_CONFIG.api.baseUrl,
  withCredentials: true,
});

interface FailedRequest {
  resolve: (token: string | null) => void;
  reject: (error: unknown) => void;
}

// Flag et file d'attente pour le rafraîchissement du token
let isRefreshing = false;
let failedQueue: FailedRequest[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Intercepteur pour ajouter le token d'accès (Bearer) aux requêtes
axiosInstance.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercepteur pour gérer l'expiration du token (401)
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Si 401 et que ce n'est pas déjà une tentative de retry
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/refresh')) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return axiosInstance(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Tentative de rafraîchissement via le Refresh Token (cookie HttpOnly)
        const response = await axios.post(
          `${APP_CONFIG.api.baseUrl}/v1/auth/refresh`,
          {},
          { withCredentials: true }
        );

        const { accessToken, expiresIn } = response.data;
        setAccessToken(accessToken, expiresIn);

        // Mettre à jour l'en-tête pour la requête originale et les suivantes
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        
        processQueue(null, accessToken);
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        // Rediriger vers le login si le refresh échoue (session expirée)
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
