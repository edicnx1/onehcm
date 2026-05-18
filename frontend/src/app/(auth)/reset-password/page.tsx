'use client';

import { useEffect, useMemo, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Lock } from 'lucide-react';
import { getAuthentification } from '@/domains/shared/api/generated/auth/authentification/authentification';
import { axiosInstance } from '@/domains/shared/api/axios-instance';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = useMemo(() => searchParams.get('token') ?? '', [searchParams]);

  const [isValidating, setIsValidating] = useState(true);
  const [isTokenValid, setIsTokenValid] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function validate() {
      setIsValidating(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      if (!token) {
        setIsTokenValid(false);
        setIsValidating(false);
        return;
      }

      try {
        const auth = getAuthentification(axiosInstance);
        await auth.getV1AuthResetPasswordValidate({ token });
        if (cancelled) return;
        setIsTokenValid(true);
      } catch {
        if (cancelled) return;
        setIsTokenValid(false);
        setErrorMessage(
          "Le lien de réinitialisation est invalide ou a expiré. Veuillez refaire une demande."
        );
      } finally {
        if (cancelled) return;
        setIsValidating(false);
      }
    }

    void validate();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!token) {
      setErrorMessage("Lien de réinitialisation invalide. Veuillez refaire une demande.");
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      setErrorMessage('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      const auth = getAuthentification(axiosInstance);
      await auth.postV1AuthResetPassword({ token, newPassword });
      setSuccessMessage(
        'Votre mot de passe a été réinitialisé avec succès. Vous pouvez vous connecter.'
      );
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => router.push('/login'), 800);
    } catch {
      setErrorMessage(
        "Impossible de réinitialiser le mot de passe pour le moment. Veuillez réessayer."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-root">
      {/* Left Panel (Desktop only) */}
      <div className="login-left relative overflow-hidden">
        {/* Shared Bubbly Mesh Gradient Background */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <motion.div
            animate={{
              x: [0, 70, -40, 0],
              y: [0, 60, -20, 0],
              scale: [1, 1.15, 0.9, 1],
            }}
            transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-[-15%] left-[-15%] w-[85%] h-[65%] bg-[#2563eb] blur-[80px] rounded-full opacity-60"
          />
          <motion.div
            animate={{
              x: [0, -60, 50, 0],
              y: [0, 50, -30, 0],
              scale: [1, 0.85, 1.15, 1],
            }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-[5%] right-[-10%] w-[85%] h-[60%] bg-[#bef264] blur-[80px] rounded-full opacity-50"
          />
        </div>

        <div className="login-left-content relative z-10">
          <p className="login-brand">
            CNXOne PAIE®<br />
            Pilotez la paie
            <br />
            autrement.
          </p>
        </div>
        <div className="login-left-footer relative z-10">
          <p>
            Découvrez la plateforme complète et flexible pour traiter vos processus internes tout en conservant clarté, fiabilité et conformité.
          </p>
        </div>
      </div>

      {/* Right Panel */}
      <div className="login-right flex items-center justify-center bg-white">
        <div className="login-card w-full max-w-[440px]">
          <div className="flex items-center gap-4 mb-6">
            <Link
              href="/login"
              className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            >
              <ArrowLeft size={24} className="text-slate-900" />
            </Link>
            <h1 className="text-2xl font-bold text-slate-900">
              Réinitialisation du mot de passe
            </h1>
          </div>

          <p className="text-slate-500 text-sm mb-10">
            Définissez un nouveau mot de passe pour votre compte.
          </p>

          {isValidating && (
            <div className="text-slate-500 text-sm mb-4" role="status">
              Vérification du lien en cours…
            </div>
          )}

          {successMessage && (
            <div className="login-success mb-4" role="status">
              {successMessage}
            </div>
          )}

          {errorMessage && (
            <div className="login-error mb-4" role="alert">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form space-y-4">
            <div className="login-field relative flex items-center">
              <Lock className="absolute left-4 text-slate-400 z-10" size={18} />
              <input
                type="password"
                placeholder="Nouveau mot de passe"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={{ paddingLeft: '3.2rem' }}
                className="login-input bg-[#f8fafc] border-slate-200 rounded-xl h-12 w-full text-sm outline-none focus:border-[#173F7A] transition-all relative z-0"
                required
                disabled={loading || isValidating || !isTokenValid}
              />
            </div>

            <div className="login-field relative flex items-center">
              <Lock className="absolute left-4 text-slate-400 z-10" size={18} />
              <input
                type="password"
                placeholder="Confirmer le mot de passe"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={{ paddingLeft: '3.2rem' }}
                className="login-input bg-[#f8fafc] border-slate-200 rounded-xl h-12 w-full text-sm outline-none focus:border-[#173F7A] transition-all relative z-0"
                required
                disabled={loading || isValidating || !isTokenValid}
              />
            </div>

            <button
              type="submit"
              className={`login-btn w-full bg-[#173F7A] hover:bg-[#102a52] text-white font-bold h-14 rounded-xl shadow-lg shadow-[#173F7A]/20 transition-all ${
                loading || isValidating || !isTokenValid
                  ? 'opacity-70 cursor-not-allowed'
                  : 'active:scale-[0.98]'
              }`}
              disabled={loading || isValidating || !isTokenValid}
            >
              {loading ? 'Réinitialisation…' : 'Réinitialiser'}
            </button>
          </form>

          {!isTokenValid && !isValidating && (
            <div className="mt-6 text-sm text-slate-600">
              <Link href="/forgot-password" className="text-[#173F7A] font-bold hover:underline">
                Faire une nouvelle demande
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
}

