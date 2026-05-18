'use client';

import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login, error, clearError } = useAuthStore();

  const [matricule, setMatricule] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setLoading(true);
    const success = await login(matricule, motDePasse);
    setLoading(false);
    if (success) {
      router.push('/employee/dashboard');
    }
  };


  return (
    <div className="login-root">
      {/* Left Panel (Hidden on Mobile via CSS) */}
      <div className="login-left relative overflow-hidden">
        {/* Shared Bubbly Mesh Gradient Background */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <motion.div 
            animate={{ x: [0, 70, -40, 0], y: [0, 60, -20, 0], scale: [1, 1.15, 0.9, 1] }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[-15%] left-[-15%] w-[85%] h-[65%] bg-[#2563eb] blur-[80px] rounded-full opacity-60" 
          />
          <motion.div 
            animate={{ x: [0, -60, 50, 0], y: [0, 50, -30, 0], scale: [1, 0.85, 1.15, 1] }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[5%] right-[-10%] w-[85%] h-[60%] bg-[#bef264] blur-[80px] rounded-full opacity-50" 
          />
        </div>

        <div className="login-left-content relative z-10">
          <p className="login-brand">
            CNXOne PAIE®<br />Pilotez la paie<br />autrement.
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
          {/* Logo */}
          <div className="login-logo-wrap mb-8">
            <Image
              src="/assets/images/logo/logo-seeg.png"
              alt="Logo SEEG"
              width={100}
              height={100}
              style={{ height: 'auto' }}
              priority
            />
          </div>

          <h1 className="login-title text-2xl font-bold text-center mb-2">Bienvenue sur votre espace SEEG</h1>
          <p className="login-subtitle text-center text-slate-500 text-sm mb-8 px-4">
            Connectez-vous avec vos identifiants pour consulter et gérer votre paie, vos congés et vos informations en toute sécurité.
          </p>

          {/* Error message */}
          {error && <div className="login-error mb-4" role="alert">{error}</div>}

          <form onSubmit={handleSubmit} className="login-form space-y-4">
            <div className="login-field relative flex items-center">
              <Mail className="absolute left-4 text-slate-400 z-10" size={18} />
              <input
                type="text"
                placeholder="Matricule"
                value={matricule}
                onChange={(e) => { setMatricule(e.target.value); clearError(); }}
                style={{ paddingLeft: '3.2rem' }}
                className="login-input bg-[#f8fafc] border-slate-200 rounded-xl h-12 w-full text-sm outline-none focus:border-[#173F7A] transition-all relative z-0"
                required
                disabled={loading}
                autoComplete="username"
              />
            </div>

            <div className="login-field relative flex items-center">
              <Lock className="absolute left-4 text-slate-400 z-10" size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Mot de passe"
                value={motDePasse}
                onChange={(e) => { setMotDePasse(e.target.value); clearError(); }}
                style={{ paddingLeft: '3.2rem', paddingRight: '3rem' }}
                className="login-input bg-[#f8fafc] border-slate-200 rounded-xl h-12 w-full text-sm outline-none focus:border-[#173F7A] transition-all relative z-0"
                required
                disabled={loading}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-4 text-slate-400 hover:text-slate-600 z-10 transition-colors"
                tabIndex={-1}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="login-options flex items-center justify-between text-sm mt-6">
              <label className="login-remember flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="login-checkbox w-4 h-4 rounded border-slate-300"
                  disabled={loading}
                />
                <span className="text-slate-700 font-medium">
                  Souviens toi de moi
                </span>
              </label>
              <Link href="/forgot-password" className="text-[#173F7A] font-bold hover:underline">
                Mot de passe oublié?
              </Link>
            </div>

            <button
              type="submit"
              className={`login-btn w-full bg-[#173F7A] hover:bg-[#102a52] text-white font-bold h-14 rounded-xl mt-8 transition-all ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
              disabled={loading}
            >
              {loading ? <span className="login-spinner" /> : 'Connexion'}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
