// App configuration

export const APP_CONFIG = {
  name: 'CNXOne Paie',
  version: '1.0.0',
  description: 'Système de gestion de paie SEEG',

  api: {
    // En développement, on utilise le proxy Next.js (/api) pour éviter les problèmes de CORS/Cookies
    baseUrl: (typeof window !== 'undefined' && window.location.hostname === 'localhost')
      ? '/api' 
      : (process.env.NEXT_PUBLIC_API_URL_BACKEND || 'https://seeg-backend.onrender.com'),
    timeout: 30000,
  },

  auth: {
    tokenKey: 'auth_token',
    refreshTokenKey: 'refresh_token',
    tokenExpiry: 3600, // 1 hour
  },

  pagination: {
    defaultPageSize: 20,
    pageSizeOptions: [10, 20, 50, 100],
  },
} as const;
