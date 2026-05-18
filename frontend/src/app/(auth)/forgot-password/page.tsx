'use client';

import { useState } from "react";
import Link from "next/link";
import { motion } from 'framer-motion';
import { Mail, ArrowLeft } from 'lucide-react';
import { getAuthentification } from '@/domains/shared/api/generated/auth/authentification/authentification';
import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';

export default function MotDePasseOubliePage() {
    const [matricule, setMatricule] = useState("");
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSuccessMessage(null);
        setErrorMessage(null);
        setLoading(true);
        try {
            const auth = getAuthentification(axiosInstance);
            await auth.postV1AuthForgotPassword(
                { matricule },
                { withCredentials: true }
            );

            setSuccessMessage(
                "Si un compte existe pour ce matricule, un lien de réinitialisation a été envoyé."
            );
        } catch {
            setErrorMessage(
                "Impossible de traiter la demande pour le moment. Veuillez réessayer."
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
                    
                    <div className="flex items-center gap-4 mb-6">
                        <Link href="/login" className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                            <ArrowLeft size={24} className="text-slate-900" />
                        </Link>
                        <h1 className="text-2xl font-bold text-slate-900">Mot de passe oublié ?</h1>
                    </div>

                    <p className="text-slate-500 text-sm mb-10">
                        Entrez votre matricule pour recevoir un lien de réinitialisation.
                    </p>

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

                    <form onSubmit={handleSubmit} className="login-form space-y-6">
                        <div className="login-field relative flex items-center">
                            <Mail className="absolute left-4 text-slate-400 z-10" size={18} />
                            <input
                                type="text"
                                placeholder="Matricule"
                                value={matricule}
                                onChange={(e) => setMatricule(e.target.value)}
                                style={{ paddingLeft: '3.2rem' }}
                                className="login-input bg-[#f8fafc] border-slate-200 rounded-xl h-12 w-full text-sm outline-none focus:border-[#173F7A] transition-all relative z-0"
                                required
                                disabled={loading}
                            />
                        </div>

                        <button 
                            type="submit" 
                            className={`login-btn w-full bg-[#173F7A] hover:bg-[#102a52] text-white font-bold h-14 rounded-xl shadow-lg shadow-[#173F7A]/20 transition-all ${loading ? 'opacity-70 cursor-not-allowed' : 'active:scale-[0.98]'}`}
                            disabled={loading}
                        >
                            {loading ? "Envoi..." : "Envoyer"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
