import axios from 'axios';
import { APP_CONFIG } from '@/config';
import { getAccessToken, setAccessToken } from '@/domains/shared/auth/services/authToken.service';

import type { AxiosRequestConfig, AxiosResponse } from 'axios';

export const axiosInstance = axios.create({
  baseURL: APP_CONFIG.api.baseUrl,
  headers: { 'Content-Type': 'application/json' },
  // Required to send/receive HttpOnly refresh cookies cross-origin.
  withCredentials: true,
});

axiosInstance.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error?.config as (typeof error.config & { _cnxRetry?: boolean }) | undefined;

    // If access token expired/invalid, try one silent refresh using the HttpOnly refresh cookie.
    if (error?.response?.status === 401 && originalRequest && !originalRequest._cnxRetry) {
      originalRequest._cnxRetry = true;
      try {
        // Use a dedicated client without interceptors to avoid infinite loops.
        const refreshClient = axios.create({
          baseURL: APP_CONFIG.api.baseUrl,
          headers: { 'Content-Type': 'application/json' },
          withCredentials: true,
        });

        const refreshResponse = await refreshClient.post(`/v1/auth/refresh`);
        const data = refreshResponse?.data as { accessToken?: string; expiresIn?: number } | undefined;

        if (data?.accessToken) {
          setAccessToken(data.accessToken, data.expiresIn);
          return axiosInstance.request(originalRequest);
        }
      } catch {
        // ignore and fallback to rejecting the original error
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Custom mutator for Orval that uses our custom axiosInstance.
 */
export const axiosMutator = <T>(config: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
  return axiosInstance(config);
};

export default axiosMutator;
