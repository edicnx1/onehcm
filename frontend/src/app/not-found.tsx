'use client';

import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

export default function NotFound() {
  return (
    <div
      className="db-root"
      style={{
        height: '100vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f4f6fa',
      }}
    >
      <div
        style={{
          textAlign: 'center',
          background: '#fff',
          padding: '3rem',
          borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
        }}
      >
        <AlertCircle
          size={48}
          color="#ef4444"
          style={{ margin: '0 auto 1rem' }}
        />
        <h1
          style={{
            fontSize: '2rem',
            fontWeight: '700',
            color: '#1a2340',
            margin: '0 0 0.5rem',
          }}
        >
          Erreur 404
        </h1>
        <p style={{ color: '#6b7a99', margin: '0 0 2rem', fontSize: '1rem' }}>
          La page que vous recherchez n&apos;existe pas encore ou a été
          déplacée.
        </p>
        <Link
          href="/dashboard"
          className="db-action-btn db-action-btn--primary"
          style={{ textDecoration: 'none', display: 'inline-flex' }}
        >
          Retourner au tableau de bord
        </Link>
      </div>
    </div>
  );
}
