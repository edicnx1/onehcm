'use client';

import { ProcessStepper } from '@/components/shared/ProcessStepper';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { mockSectorStatus } from '@/data/mockData';
import { usePayrollCycleStore } from '@/domains/paie/cycles/store';
import { PayrollStage } from '@/domains/paie/cycles/types/payroll';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import clsx from 'clsx';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import React from 'react';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subtitle?: string;
  color?: 'blue' | 'green' | 'orange' | 'red';
  onClick?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  icon,
  label,
  value,
  subtitle,
  color = 'blue',
  onClick,
}) => {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    green: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    orange: 'bg-amber-50 border-amber-200 text-amber-700',
    red: 'bg-red-50 border-red-200 text-red-700',
  };

  return (
    <div
      className={clsx(
        'rounded-lg border-2 p-4 cursor-pointer transition-all hover:shadow-md',
        colorClasses[color]
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium opacity-75">{label}</p>
          <p className="text-3xl font-bold mt-2">{value}</p>
          {subtitle && <p className="text-xs mt-1 opacity-60">{subtitle}</p>}
        </div>
        <div className="text-2xl opacity-50">{icon}</div>
      </div>
    </div>
  );
};

interface DashboardProps {
  compact?: boolean;
}

/**
 * Dashboard générique avec vues différentes selon le rôle
 */
export const PayrollDashboard: React.FC<DashboardProps> = ({
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  compact = false,
}) => {
  const { currentRole } = useAuthStore();
  const { currentCycle } = usePayrollCycleStore();

  if (!currentRole || !currentCycle) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-slate-500">Chargement des données...</p>
      </div>
    );
  }

  // Vue pour Chef de Secteur
  if (currentRole === UserRole.CHEF_SECTEUR) {
    const sectorStatus = mockSectorStatus[0]; // Électricité Ouest
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900">
          Vue Chef de Secteur
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<Users size={24} />}
            label="Employés du Secteur"
            value={sectorStatus.employeeCount}
            color="blue"
          />
          <StatCard
            icon={<CheckCircle2 size={24} />}
            label="Complétés"
            value={sectorStatus.completedCount}
            color="green"
          />
          <StatCard
            icon={<Clock size={24} />}
            label="En Attente"
            value={sectorStatus.pendingCount}
            color="orange"
          />
          <StatCard
            icon={<AlertCircle size={24} />}
            label="Rejetés"
            value={sectorStatus.rejectedCount}
            color="red"
          />
        </div>

        <Card className="p-6">
          <div className="mb-4">
            <h3 className="text-lg font-bold text-slate-900">
              Progression du Secteur
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              {sectorStatus.sectorName}
            </p>
          </div>

          <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-emerald-500 h-full transition-all rounded-full"
              style={{
                width: `${sectorStatus.completionPercentage}%`,
              }}
            ></div>
          </div>

          <div className="mt-4 text-center">
            <p className="text-2xl font-bold text-slate-900">
              {sectorStatus.completionPercentage.toFixed(1)}%
            </p>
            <p className="text-sm text-slate-600 mt-1">
              {sectorStatus.completedCount} / {sectorStatus.employeeCount}{' '}
              employés complétés
            </p>
          </div>

          <div className="mt-6 flex gap-3">
            <Button className="flex-1 bg-blue-600 hover:bg-blue-700">
              Transmettre RIA/AE
            </Button>
            <Button variant="outline" className="flex-1">
              Voir Détails
            </Button>
          </div>
        </Card>

        <ProcessStepper currentCycle={currentCycle} compact={true} />
      </div>
    );
  }

  // Vue pour Correspondant RH
  if (currentRole === UserRole.CORRESPONDANT_RH) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const stage3Status = currentCycle.stageStatuses[PayrollStage.STAGE_3];
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const stage4Status = currentCycle.stageStatuses[PayrollStage.STAGE_4];

    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900">
          Saisie Éléments Variables (EVA)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            icon={<Users size={24} />}
            label="Employés à traiter"
            value="45"
            color="blue"
          />
          <StatCard
            icon={<CheckCircle2 size={24} />}
            label="Données valides"
            value="38"
            color="green"
          />
          <StatCard
            icon={<AlertCircle size={24} />}
            label="Anomalies détectées"
            value="3"
            color="orange"
          />
        </div>

        <Card className="p-6 border-2 border-amber-300 bg-amber-50">
          <div className="flex items-start gap-3">
            <AlertCircle
              className="text-amber-600 flex-shrink-0 mt-1"
              size={20}
            />
            <div>
              <h3 className="font-bold text-amber-900">
                Validation Temps Réel Actif
              </h3>
              <p className="text-sm text-amber-700 mt-1">
                Les saisies sont validées en temps réel. Surveillez les
                anomalies pour éviter les rejets.
              </p>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button className="h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold">
            <Zap className="mr-2" size={18} />
            Saisir Données EVA
          </Button>
          <Button variant="outline" className="h-12 font-bold">
            Afficher Grille Interactive
          </Button>
        </div>

        <ProcessStepper currentCycle={currentCycle} compact={true} />
      </div>
    );
  }

  // Vue pour Gestionnaire Paie
  if (currentRole === UserRole.GESTIONNAIRE_PAIE) {
    const stage6Status = currentCycle.stageStatuses[PayrollStage.STAGE_6];

    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900">
          Gestion du Moteur de Paie
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<Zap size={24} />}
            label="Moteur Paie"
            value={stage6Status === 'completed' ? '✓ Exécuté' : '⊘ Prêt'}
            color={stage6Status === 'completed' ? 'green' : 'blue'}
          />
          <StatCard
            icon={<CheckCircle2 size={24} />}
            label="Pré-bulletins"
            value="45"
            color="green"
          />
          <StatCard
            icon={<AlertCircle size={24} />}
            label="À vérifier"
            value="5"
            color="orange"
          />
          <StatCard
            icon={<BarChart3 size={24} />}
            label="Masse salariale"
            value="12.5M"
            color="blue"
          />
        </div>

        <Card className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-indigo-200">
          <h3 className="text-lg font-bold text-indigo-900 mb-3">
            Actions Principales
          </h3>
          <div className="space-y-3">
            <Button className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 text-white font-bold justify-start">
              <Zap className="mr-3" size={18} />
              Exécuter Moteur de Paie
            </Button>
            <Button
              variant="outline"
              className="w-full h-12 font-bold justify-start"
            >
              Vérifier Pré-bulletins
            </Button>
            <Button
              variant="outline"
              className="w-full h-12 font-bold justify-start"
            >
              Approuver/Rejeter
            </Button>
          </div>
        </Card>

        <ProcessStepper currentCycle={currentCycle} compact={true} />
      </div>
    );
  }

  // Vue pour Chef de Service Paie
  if (currentRole === UserRole.CHEF_SERVICE_PAIE) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900">
          Approbation & Signature Électronique
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            icon={<CheckCircle2 size={24} />}
            label="À approuver"
            value="45"
            color="orange"
          />
          <StatCard
            icon={<TrendingUp size={24} />}
            label="Approuvés"
            value="89"
            color="green"
          />
          <StatCard
            icon={<AlertCircle size={24} />}
            label="Rejets"
            value="2"
            color="red"
          />
        </div>

        <Card className="p-6 bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200">
          <h3 className="text-lg font-bold text-emerald-900 mb-3">
            Signature Électronique Sécurisée
          </h3>
          <Button className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
            Signer Bulletins (OTP)
          </Button>
        </Card>

        <ProcessStepper currentCycle={currentCycle} compact={true} />
      </div>
    );
  }

  // Vue pour DFC
  if (currentRole === UserRole.DFC) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900">
          Préparer Export Bancaire
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            icon={<Users size={24} />}
            label="Bulletins à transférer"
            value="134"
            color="blue"
          />
          <StatCard
            icon={<CheckCircle2 size={24} />}
            label="Transférés"
            value="0"
            color="green"
          />
          <StatCard
            icon={<BarChart3 size={24} />}
            label="Montant Total"
            value="45.2M"
            color="blue"
          />
        </div>

        <Card className="p-6 bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200">
          <h3 className="text-lg font-bold text-purple-900 mb-3">
            Fichier Bancaire XML
          </h3>
          <Button className="w-full h-12 bg-purple-600 hover:bg-purple-700 text-white font-bold">
            Générer et Exporter XML
          </Button>
        </Card>

        <ProcessStepper currentCycle={currentCycle} compact={true} />
      </div>
    );
  }

  // Vue par défaut - Collaborateur
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-slate-900">Mes Bulletins</h2>

      <Card className="p-6">
        <p className="text-slate-600 text-center py-8">
          Aucun bulletin disponible pour le moment
        </p>
      </Card>

      <ProcessStepper currentCycle={currentCycle} compact={true} />
    </div>
  );
};

export default PayrollDashboard;
