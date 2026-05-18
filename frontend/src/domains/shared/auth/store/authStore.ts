import { User as PayrollUser } from '@/domains/paie/cycles/types/payroll';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getAuthentification } from '@/domains/shared/api/generated/auth/authentification/authentification';
import type { DebugLoginRequest, LoginRequest } from '@/domains/shared/api/generated/auth/model';
import { axiosInstance as backendClient } from '@/domains/shared/api/axios-instance';
import {
  clearAccessToken,
  setAccessToken,
} from '@/domains/shared/auth/services/authToken.service';

/* ─── Types ─────────────────────────────────────────────────────────── */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

// Utiliser le type de payroll pour compatibilité
export type User = PayrollUser;

interface AuthState {
  // Interface originale (pour login)
  user: AuthUser | null;
  isAuthenticated: boolean;
  error: string | null;
  login: (matricule: string, motDePasse: string) => Promise<boolean>;
  loginDebug: (role: string, matricule?: string) => Promise<boolean>;
  logout: () => void;
  clearError: () => void;

  // Interface supplémentaire (pour compatibilité avec payrollStore)
  currentUser: User | null;
  currentRole: UserRole | null;
  setCurrentUser: (user: User | null) => void;
  switchRole: (role: UserRole) => void;
}

/* Mapping label backend → ID enum (le backend renvoie parfois le libellé affiché) */
const LABEL_TO_ROLE_ID: Record<string, string> = {
  'Admin SIRH':        'ADMIN_SIRH',
  'Chef Service Paie': 'CHEF_SERVICE_PAIE',
  'Chef de Secteur':   'CHEF_SECTEUR',
  'Correspondant RH':  'CORR_RH',
  'DFC':               'DFC',
  'DSI':               'DSI',
  'Employé':           'EMPLOYE',
  'Employe':           'EMPLOYE',
  'Gestionnaire Paie': 'GESTIONNAIRE_PAIE',
};

function normalizeRole(raw?: string | null): string {
  if (!raw) return UserRole.GESTIONNAIRE_PAIE;
  return LABEL_TO_ROLE_ID[raw] ?? raw;
}

/** Réponse normalisée de l'API /v1/auth/login */
interface LoginApiResponse {
  accessToken?: string;
  expiresIn?: number;
  user?: {
    id?: string;
    nom?: string;
    prenom?: string;
    fullName?: string;
    email?: string;
    role?: string;
    avatar?: string | null;
  };
}

/**
 * Pose un cookie de session visible par le middleware Next.js (Edge Runtime).
 * Ce cookie est nécessaire car le `refresh_token` HttpOnly est émis par le
 * domaine Render et n'est pas accessible depuis localhost.
 * Il ne contient aucune donnée sensible — il sert uniquement d'indicateur
 * de présence de session.
 */
function setSessionCookie(expiresInSeconds: number): void {
  if (typeof document === 'undefined') return;
  const isProduction = process.env.NODE_ENV === 'production';
  const secureFlag = isProduction ? '; Secure' : '';
  document.cookie = `has_session=1; path=/; max-age=${expiresInSeconds}; SameSite=Lax${secureFlag}`;
}

/** Supprime le cookie de session frontend. */
function clearSessionCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = 'has_session=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
}

/* ─── Store ──────────────────────────────────────────────────────────── */

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      error: null,
      currentUser: null,
      currentRole: null,

      login: async (matricule: string, motDePasse: string): Promise<boolean> => {
        try {
          const auth = getAuthentification(backendClient);
          const loginRequest: LoginRequest = {
            matricule,
            password: motDePasse,
          };

          const response = await auth.postV1AuthLogin(loginRequest, {
            withCredentials: true,
          });

          if (response.status === 200) {
            const responseData = response.data as LoginApiResponse | undefined;
            const data = responseData ?? {};

            if (!data.accessToken) {
              set({
                error: 'Matricule ou mot de passe incorrect.',
                isAuthenticated: false,
                user: null,
                currentUser: null,
                currentRole: null,
              });
              return false;
            }

            // Access token conservé en mémoire uniquement (pas de localStorage).
            setAccessToken(data.accessToken, data.expiresIn);

            const authUser: AuthUser = {
              id: data.user?.id ?? matricule,
              name:
                data.user?.fullName ??
                (`${data.user?.nom ?? ''} ${data.user?.prenom ?? ''}`.trim() || matricule),
              email: data.user?.email ?? '',
              role: normalizeRole(data.user?.role) as UserRole,
              avatar: (typeof data.user?.avatar === 'string' && (data.user.avatar.startsWith('http') || data.user.avatar.startsWith('/'))) ? data.user.avatar : undefined,
            };

            set({
              user: authUser,
              currentUser: authUser,
              currentRole: authUser.role,
              isAuthenticated: true,
              error: null,
            });

            // Cookie de présence pour le middleware Next.js (Edge Runtime).
            setSessionCookie(data.expiresIn ?? 3600);

            return true;
          }

          set({
            error: 'Matricule ou mot de passe incorrect.',
            isAuthenticated: false,
            user: null,
            currentUser: null,
            currentRole: null,
          });
          return false;
        } catch {
          set({
            error: 'Matricule ou mot de passe incorrect.',
            isAuthenticated: false,
            user: null,
            currentUser: null,
            currentRole: null,
          });
          return false;
        }
      },

      loginDebug: async (role: string, matricule?: string): Promise<boolean> => {
        try {
          const auth = getAuthentification(backendClient);
          const debugRequest: DebugLoginRequest = {
            role,
            matricule: matricule ?? role,
          };

          const response = await auth.postV1AuthLoginDebug(debugRequest, {
            withCredentials: true,
          });

          if (response.status === 200) {
            const data = (response as unknown as { data?: LoginApiResponse }).data ?? {};

            if (!data.accessToken) {
              set({ error: 'Connexion debug impossible.', isAuthenticated: false, user: null, currentUser: null, currentRole: null });
              return false;
            }

            setAccessToken(data.accessToken, data.expiresIn);

            const authUser: AuthUser = {
              id: data.user?.id ?? (matricule ?? role),
              name: data.user?.fullName ?? (`${data.user?.nom ?? ''} ${data.user?.prenom ?? ''}`.trim() || role),
              email: data.user?.email ?? '',
              role: normalizeRole(data.user?.role ?? role) as UserRole,
              avatar: (typeof data.user?.avatar === 'string' && (data.user.avatar.startsWith('http') || data.user.avatar.startsWith('/'))) ? data.user.avatar : undefined,
            };

            set({ user: authUser, currentUser: authUser, currentRole: authUser.role, isAuthenticated: true, error: null });
            setSessionCookie(data.expiresIn ?? 3600);
            return true;
          }

          set({ error: 'Connexion debug impossible.', isAuthenticated: false, user: null, currentUser: null, currentRole: null });
          return false;
        } catch {
          set({ error: 'Connexion debug impossible.', isAuthenticated: false, user: null, currentUser: null, currentRole: null });
          return false;
        }
      },

      logout: () => {
        // Le refresh_token HttpOnly est invalidé par le backend (/v1/auth/logout).
        // On déclenche l'appel de manière non bloquante, puis on purge l'état local.
        if (typeof window !== 'undefined') {
          void (async () => {
            try {
              const auth = getAuthentification(backendClient);
              await auth.postV1AuthLogout({ withCredentials: true });
            } catch {
              // Non bloquant : la session locale est purgée dans tous les cas.
            }
          })();

          // Supprimer les cookies de session (legacy + actuel).
          document.cookie =
            'auth_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
          clearSessionCookie();
        }

        clearAccessToken();
        set({
          user: null,
          currentUser: null,
          currentRole: null,
          isAuthenticated: false,
          error: null,
        });
      },

      clearError: () => set({ error: null }),

      setCurrentUser: (user) =>
        set({
          currentUser: user,
          user: user,
          currentRole: user?.role ?? null,
          isAuthenticated: !!user,
        }),

      switchRole: (role) =>
        set((state) => ({
          currentRole: role,
          currentUser: state.currentUser ? { ...state.currentUser, role } : null,
          user: state.user ? { ...state.user, role } : null,
        })),
    }),
    {
      name: 'cnxone-auth',
      // Ne persister que les informations non-sensibles (jamais de token).
      partialize: (state) => ({
        user: state.user,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const user = state?.user ?? null;
        if (!user) return;
        state.setCurrentUser(user);
      },
    }
  )
);
