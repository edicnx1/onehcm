'use client';

import axios from 'axios';
import {
  AlertTriangle,
  RefreshCw,
  ServerCrash,
  ShieldAlert,
  Timer,
  WifiOff,
} from 'lucide-react';
import React from 'react';

type ErrorConfig = {
  icon: React.ReactNode;
  title: string;
  description: string;
  accentColor: string;
  bgColor: string;
};

const NETWORK_CODES = new Set([
  'ERR_NETWORK',
  'ECONNREFUSED',
  'ECONNRESET',
  'ENETUNREACH',
  'ENOTFOUND',
]);

function resolveErrorConfig(error: unknown): ErrorConfig {
  const isOffline = typeof window !== 'undefined' && !navigator.onLine;

  if (axios.isAxiosError(error)) {
    // Timeout / réseau trop lent
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return {
        icon: <Timer size={36} strokeWidth={1.5} />,
        title: 'Connexion trop lente',
        description:
          'Le chargement a pris trop de temps. Vérifiez votre réseau et réessayez.',
        accentColor: '#f59e0b',
        bgColor: '#fffbeb',
      };
    }

    // Aucune réponse du serveur ou code réseau Axios connu
    if (!error.response || NETWORK_CODES.has(error.code ?? '')) {
      return {
        icon: <WifiOff size={36} strokeWidth={1.5} />,
        title: isOffline ? 'Vous êtes hors ligne' : 'Connexion perdue',
        description: isOffline
          ? 'Vérifiez votre connexion Internet et réessayez.'
          : 'La connexion a été interrompue. Vérifiez votre réseau et réessayez.',
        accentColor: '#f59e0b',
        bgColor: '#fffbeb',
      };
    }

    const status = error.response.status;

    if (status === 401) {
      return {
        icon: <ShieldAlert size={36} strokeWidth={1.5} />,
        title: 'Session expirée',
        description: 'Votre session a expiré. Reconnectez-vous pour continuer.',
        accentColor: '#6366f1',
        bgColor: '#eef2ff',
      };
    }

    if (status === 403) {
      return {
        icon: <ShieldAlert size={36} strokeWidth={1.5} />,
        title: 'Accès non autorisé',
        description:
          "Vous n'avez pas les droits nécessaires pour accéder à ces informations.",
        accentColor: '#6366f1',
        bgColor: '#eef2ff',
      };
    }

    // 502/503/504 : erreurs de gateway/proxy souvent causées par une coupure réseau
    // Le routeur répond avec un 5xx même quand c'est un problème de connectivité
    if (status === 502 || status === 503 || status === 504) {
      return {
        icon: <WifiOff size={36} strokeWidth={1.5} />,
        title: isOffline
          ? 'Vous êtes hors ligne'
          : 'Service temporairement inaccessible',
        description: isOffline
          ? 'Vérifiez votre connexion Internet et réessayez.'
          : 'La connexion au service a été interrompue. Vérifiez votre réseau et réessayez.',
        accentColor: '#f59e0b',
        bgColor: '#fffbeb',
      };
    }

    if (status >= 500) {
      if (isOffline) {
        return {
          icon: <WifiOff size={36} strokeWidth={1.5} />,
          title: 'Vous êtes hors ligne',
          description: 'Vérifiez votre connexion Internet et réessayez.',
          accentColor: '#f59e0b',
          bgColor: '#fffbeb',
        };
      }
      return {
        icon: <ServerCrash size={36} strokeWidth={1.5} />,
        title: 'Un problème est survenu de notre côté',
        description:
          'Nos équipes sont informées. Réessayez dans quelques instants.',
        accentColor: '#ef4444',
        bgColor: '#fef2f2',
      };
    }
  }

  // Hors ligne sans erreur Axios (fetch natif, etc.)
  if (isOffline) {
    return {
      icon: <WifiOff size={36} strokeWidth={1.5} />,
      title: 'Vous êtes hors ligne',
      description: 'Vérifiez votre connexion Internet et réessayez.',
      accentColor: '#f59e0b',
      bgColor: '#fffbeb',
    };
  }

  return {
    icon: <AlertTriangle size={36} strokeWidth={1.5} />,
    title: 'Une erreur inattendue est survenue',
    description: 'Réessayez ou contactez le support si le problème persiste.',
    accentColor: '#ef4444',
    bgColor: '#fef2f2',
  };
}

interface ErrorStateProps {
  error?: unknown;
  onRetry?: () => void;
  isFetching?: boolean;
  /** Nombre de colonnes si utilisé dans un <tbody> (enveloppe dans <tr><td colSpan>) */
  colSpan?: number;
}

export function ErrorState({
  error,
  onRetry,
  isFetching,
  colSpan,
}: ErrorStateProps) {
  const cfg = resolveErrorConfig(error);

  const content = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1rem',
        padding: '2.5rem 1.5rem',
        textAlign: 'center',
        maxWidth: '400px',
        margin: '0 auto',
      }}
    >
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: '50%',
          background: cfg.bgColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: cfg.accentColor,
          flexShrink: 0,
        }}
      >
        {cfg.icon}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        <p
          style={{
            fontSize: '0.95rem',
            fontWeight: '700',
            color: '#1a2340',
            margin: 0,
          }}
        >
          {cfg.title}
        </p>
        <p
          style={{
            fontSize: '0.82rem',
            color: '#6b7a99',
            margin: 0,
            lineHeight: '1.55',
          }}
        >
          {cfg.description}
        </p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          disabled={isFetching}
          style={{
            marginTop: '0.25rem',
            padding: '0.5rem 1.5rem',
            border: `1.5px solid ${cfg.accentColor}`,
            borderRadius: '8px',
            background: '#fff',
            fontSize: '0.82rem',
            color: cfg.accentColor,
            fontWeight: '600',
            cursor: isFetching ? 'not-allowed' : 'pointer',
            fontFamily: 'inherit',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            opacity: isFetching ? 0.6 : 1,
            transition: 'opacity 0.15s',
          }}
        >
          <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
          {isFetching ? 'Chargement...' : 'Réessayer'}
        </button>
      )}
    </div>
  );

  if (colSpan !== undefined) {
    return (
      <tr>
        <td colSpan={colSpan} style={{ padding: 0 }}>
          {content}
        </td>
      </tr>
    );
  }

  return content;
}
