'use client';

import { ReactNode } from 'react';
import { useAuthRefresh } from '@/domains/shared/auth/hooks/useAuthRefresh';

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Provider d'authentification qui gère le refresh silencieux des tokens.
 * Conforme aux spécifications auth-design_fr.md :
 * - Refresh silencieux à exp - 60s
 * - Access token en mémoire (pas localStorage)
 * - Refresh token en cookie HttpOnly
 */
export function AuthProvider({ children }: AuthProviderProps) {
  // Active le refresh silencieux automatique
  useAuthRefresh();

  return <>{children}</>;
}
