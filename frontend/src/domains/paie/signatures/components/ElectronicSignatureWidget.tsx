'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import clsx from 'clsx';
import { CheckCircle2, Lock, Mail } from 'lucide-react';
import React, { useState } from 'react';

interface ElectronicSignatureProps {
  onSign?: (otp: string) => Promise<void>;
  isLoading?: boolean;
  email?: string;
  userName?: string;
}

interface SignatureStep {
  step: 1 | 2 | 3;
  status: 'idle' | 'loading' | 'success' | 'error';
  message?: string;
}

/**
 * Composant de signature électronique sécurisée avec OTP
 */
export const ElectronicSignatureWidget: React.FC<ElectronicSignatureProps> = ({
  onSign,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  isLoading = false,
  email = 'user@seeg.sn',
  userName = 'Amadou BA',
}) => {
  const [step, setStep] = useState<SignatureStep>({
    step: 1,
    status: 'idle',
  });
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const handleRequestOTP = async () => {
    setStep({ step: 1, status: 'loading', message: "Envoi de l'OTP..." });

    // Simulation d'envoi d'OTP
    await new Promise((resolve) => setTimeout(resolve, 1500));

    setStep({
      step: 1,
      status: 'success',
      message: `OTP envoyé à ${email}`,
    });
    setOtpSent(true);

    // Simuler le passage à l'étape 2
    setTimeout(
      () =>
        setStep({
          step: 2,
          status: 'idle',
          message: "Veuillez entrer l'OTP reçu",
        }),
      1500
    );
  };

  const handleVerifyOTP = async () => {
    if (otp.length < 6) {
      setStep({
        step: 2,
        status: 'error',
        message: "L'OTP doit contenir au moins 6 caractères",
      });
      return;
    }

    setStep({
      step: 2,
      status: 'loading',
      message: "Vérification de l'OTP...",
    });

    // Simulation de vérification d'OTP
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Succès
    setStep({
      step: 3,
      status: 'success',
      message: 'OTP vérifié avec succès!',
    });

    // Appel du callback de signature
    if (onSign) {
      try {
        await onSign(otp);
      } catch {
        // En cas d'erreur, afficher un message
        setStep({
          step: 2,
          status: 'error',
          message: 'Erreur lors de la signature',
        });
      }
    }

    // Succès final
    setTimeout(
      () =>
        setStep({
          step: 3,
          status: 'success',
          message: 'Bulletins signés avec succès!',
        }),
      1000
    );
  };

  return (
    <div className="bg-white rounded-lg border-2 border-indigo-200 shadow-lg overflow-hidden">
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white p-6">
        <div className="flex items-center gap-3">
          <Lock size={28} />
          <div>
            <h3 className="text-xl font-bold">
              Signature Électronique Sécurisée
            </h3>
            <p className="text-indigo-100 text-sm mt-1">
              OTP - One-Time Password
            </p>
          </div>
        </div>
      </div>

      <div className="p-8">
        {/* Progress Indicator */}
        <div className="flex items-center justify-between mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center flex-1">
              <div
                className={clsx(
                  'w-10 h-10 rounded-full flex items-center justify-center font-bold text-white transition-all',
                  step.step >= s ? 'bg-indigo-600' : 'bg-slate-300'
                )}
              >
                {step.step > s ? '✓' : s}
              </div>
              {s < 3 && (
                <div
                  className={clsx(
                    'flex-1 h-1 mx-2 transition-all',
                    step.step > s ? 'bg-indigo-600' : 'bg-slate-300'
                  )}
                />
              )}
            </div>
          ))}
        </div>

        {/* Étape 1: Demander OTP */}
        {step.step === 1 && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-sm text-slate-600 font-medium">
                Signataire autorisé
              </p>
              <p className="text-lg font-bold text-slate-900 mt-1">
                {userName}
              </p>
              <p className="text-sm text-slate-600 mt-2">{email}</p>
            </div>

            <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
              <p className="text-sm text-indigo-900">
                <Lock className="inline mr-2" size={16} />
                Un code de vérification unique sera envoyé à votre adresse email
              </p>
            </div>

            {step.status === 'success' && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-3">
                <CheckCircle2
                  className="text-emerald-600 flex-shrink-0 mt-0.5"
                  size={20}
                />
                <div>
                  <p className="font-semibold text-emerald-900 text-sm">
                    {step.message}
                  </p>
                </div>
              </div>
            )}

            <Button
              className={clsx(
                'w-full h-12 font-bold text-lg transition-all',
                step.status === 'loading'
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              )}
              onClick={handleRequestOTP}
              disabled={step.status === 'loading' || otpSent}
            >
              {step.status === 'loading' && '⟳ Envoi en cours...'}
              {step.status === 'success' && '✓ OTP Envoyé'}
              {step.status === 'idle' && !otpSent && 'Envoyer Code OTP'}
            </Button>
          </div>
        )}

        {/* Étape 2: Vérifier OTP */}
        {step.step === 2 && (
          <div className="space-y-4">
            <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
              <Mail className="inline text-indigo-600 mr-2" size={20} />
              <p className="text-sm text-indigo-900 font-medium mt-2">
                Un code à 6 chiffres a été envoyé à {email}
              </p>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900 mb-2">
                Code OTP
              </label>
              <Input
                type="text"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.toUpperCase())}
                maxLength={6}
                className="text-2xl tracking-widest text-center font-mono"
                disabled={
                  step.status === 'loading' || step.status === 'success'
                }
              />
            </div>

            {step.status === 'error' && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-900">⚠️ {step.message}</p>
              </div>
            )}

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setStep({ step: 1, status: 'idle' });
                  setOtp('');
                  setOtpSent(false);
                }}
                disabled={step.status === 'loading'}
              >
                Retour
              </Button>
              <Button
                className={clsx(
                  'flex-1 font-bold',
                  step.status === 'loading'
                    ? 'bg-slate-400 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                )}
                onClick={handleVerifyOTP}
                disabled={step.status === 'loading' || otp.length !== 6}
              >
                {step.status === 'loading' && '⟳ Vérification...'}
                {step.status !== 'loading' && 'Vérifier OTP'}
              </Button>
            </div>
          </div>
        )}

        {/* Étape 3: Signature complétée */}
        {step.step === 3 && (
          <div className="space-y-6 text-center">
            {step.status === 'success' ? (
              <>
                <div className="flex justify-center">
                  <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="text-emerald-600" size={48} />
                  </div>
                </div>

                <div>
                  <h4 className="text-2xl font-bold text-slate-900 mb-2">
                    Signature réussie!
                  </h4>
                  <p className="text-slate-600 text-sm">
                    Tous les bulletins ont été signés numériquement
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-lg text-sm text-slate-600 space-y-1">
                  <p>
                    <strong>Signataire:</strong> {userName}
                  </p>
                  <p>
                    <strong>Date/Heure:</strong>{' '}
                    {new Date().toLocaleString('fr-FR')}
                  </p>
                  <p>
                    <strong>Nombre de bulletins:</strong> 45
                  </p>
                  <p>
                    <strong>Hash de signature:</strong>
                    <code className="ml-2 text-xs">a7f3b9c2d1e6f8...</code>
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => window.print()}
                  >
                    Imprimer Certificat
                  </Button>
                  <Button
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => {
                      setStep({ step: 1, status: 'idle' });
                      setOtp('');
                      setOtpSent(false);
                    }}
                  >
                    Terminer
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-center">
                  <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
                    <Lock className="text-red-600" size={48} />
                  </div>
                </div>
                <div>
                  <h4 className="text-2xl font-bold text-red-900">
                    Erreur de signature
                  </h4>
                  <p className="text-red-700 text-sm mt-2">{step.message}</p>
                </div>
                <Button
                  className="w-full bg-red-600 hover:bg-red-700"
                  onClick={() => {
                    setStep({ step: 1, status: 'idle' });
                    setOtp('');
                    setOtpSent(false);
                  }}
                >
                  Réessayer
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ElectronicSignatureWidget;
