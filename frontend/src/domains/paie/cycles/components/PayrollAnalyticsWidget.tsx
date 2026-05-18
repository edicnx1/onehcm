'use client';

import { Card } from '@/components/ui/card';
import { SectorPayrollStatus } from '@/domains/paie/cycles/types/payroll';
import clsx from 'clsx';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  TrendingUp,
} from 'lucide-react';
import React from 'react';

interface AnalyticsWidgetProps {
  sectors: SectorPayrollStatus[];
  title?: string;
  compact?: boolean;
}

/**
 * Widget de dashboard analytics - État d'avancement de la collecte par secteur
 */
export const PayrollAnalyticsWidget: React.FC<AnalyticsWidgetProps> = ({
  sectors,
  title = "État d'Avancement par Secteur",
  compact = false,
}) => {
  const overallCompletion =
    sectors.reduce((sum, s) => sum + s.completionPercentage, 0) /
    sectors.length;

  if (compact) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-6">{title}</h3>

        <div className="space-y-4">
          {sectors.map((sector) => (
            <div key={sector.sectorId} className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900 text-sm">
                    {sector.sectorName}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    {sector.completedCount} / {sector.employeeCount} complétés
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-lg text-slate-900">
                    {sector.completionPercentage.toFixed(1)}%
                  </p>
                </div>
              </div>

              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-emerald-600 h-full transition-all"
                  style={{
                    width: `${sector.completionPercentage}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Overall stats */}
        <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-slate-900">
              {sectors.reduce((sum, s) => sum + s.completedCount, 0)}
            </div>
            <p className="text-xs text-slate-600 mt-1">Complétées</p>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-slate-900">
              {sectors.reduce((sum, s) => sum + s.pendingCount, 0)}
            </div>
            <p className="text-xs text-slate-600 mt-1">En attente</p>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-slate-900">
              {sectors.reduce((sum, s) => sum + s.rejectedCount, 0)}
            </div>
            <p className="text-xs text-slate-600 mt-1">Rejetées</p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec statistiques globales */}
      <Card className="p-6 bg-gradient-to-br from-slate-50 to-indigo-50 border-indigo-200">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">{title}</h2>
            <p className="text-slate-600 text-sm">
              Collecte des variables de paie - Mars 2026
            </p>
          </div>
          <Activity className="text-indigo-600" size={32} />
        </div>

        <div className="grid grid-cols-4 gap-4">
          <div className="p-4 bg-white rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600 uppercase font-bold">
                  Avancement Global
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  {overallCompletion.toFixed(1)}%
                </p>
              </div>
              <TrendingUp className="text-emerald-600" size={32} />
            </div>
          </div>

          <div className="p-4 bg-white rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600 uppercase font-bold">
                  Complétées
                </p>
                <p className="text-3xl font-bold text-emerald-600 mt-2">
                  {sectors.reduce((sum, s) => sum + s.completedCount, 0)}
                </p>
              </div>
              <CheckCircle2 className="text-emerald-600" size={32} />
            </div>
          </div>

          <div className="p-4 bg-white rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600 uppercase font-bold">
                  En Attente
                </p>
                <p className="text-3xl font-bold text-amber-600 mt-2">
                  {sectors.reduce((sum, s) => sum + s.pendingCount, 0)}
                </p>
              </div>
              <Clock className="text-amber-600" size={32} />
            </div>
          </div>

          <div className="p-4 bg-white rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600 uppercase font-bold">
                  Rejetées
                </p>
                <p className="text-3xl font-bold text-red-600 mt-2">
                  {sectors.reduce((sum, s) => sum + s.rejectedCount, 0)}
                </p>
              </div>
              <AlertCircle className="text-red-600" size={32} />
            </div>
          </div>
        </div>
      </Card>

      {/* Détails par secteur */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {sectors.map((sector) => {
          const isComplete = sector.completionPercentage >= 100;
          const isWarning =
            sector.completionPercentage >= 75 &&
            sector.completionPercentage < 100;
          const isAlert = sector.completionPercentage < 75;

          return (
            <Card
              key={sector.sectorId}
              className={clsx(
                'p-6 border-l-4',
                isComplete && 'border-l-emerald-500 bg-emerald-50',
                isWarning && 'border-l-amber-500 bg-amber-50',
                isAlert && 'border-l-red-500 bg-red-50'
              )}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">
                    {sector.sectorName}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Mise à jour:{' '}
                    {new Date(sector.lastUpdate).toLocaleString('fr-FR')}
                  </p>
                </div>
                <span
                  className={clsx(
                    'px-3 py-1 rounded-full font-bold text-white text-sm',
                    isComplete && 'bg-emerald-500',
                    isWarning && 'bg-amber-500',
                    isAlert && 'bg-red-500'
                  )}
                >
                  {sector.completionPercentage.toFixed(1)}%
                </span>
              </div>

              {/* Barre de progression */}
              <div className="mb-4">
                <div className="w-full bg-slate-300 rounded-full h-3 overflow-hidden">
                  <div
                    className={clsx(
                      'h-full transition-all',
                      isComplete && 'bg-emerald-500',
                      isWarning && 'bg-amber-500',
                      isAlert && 'bg-red-500'
                    )}
                    style={{
                      width: `${sector.completionPercentage}%`,
                    }}
                  />
                </div>
              </div>

              {/* Détails */}
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-slate-600 text-xs font-bold uppercase">
                    Complétées
                  </p>
                  <p className="font-bold text-slate-900 text-lg mt-1">
                    {sector.completedCount}
                  </p>
                </div>
                <div>
                  <p className="text-slate-600 text-xs font-bold uppercase">
                    En Attente
                  </p>
                  <p className="font-bold text-amber-600 text-lg mt-1">
                    {sector.pendingCount}
                  </p>
                </div>
                <div>
                  <p className="text-slate-600 text-xs font-bold uppercase">
                    Rejetées
                  </p>
                  <p className="font-bold text-red-600 text-lg mt-1">
                    {sector.rejectedCount}
                  </p>
                </div>
              </div>

              {/* Message d'état */}
              {isAlert && (
                <div className="mt-4 p-3 bg-red-100 border border-red-300 rounded text-red-800 text-sm font-medium">
                  ⚠️ Secteur en retard - Intervention requise
                </div>
              )}
              {isWarning && (
                <div className="mt-4 p-3 bg-amber-100 border border-amber-300 rounded text-amber-800 text-sm font-medium">
                  ⏱️ À finaliser avant fin de jour
                </div>
              )}
              {isComplete && (
                <div className="mt-4 p-3 bg-emerald-100 border border-emerald-300 rounded text-emerald-800 text-sm font-medium">
                  ✓ Prêt pour l&apos;étape suivante
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default PayrollAnalyticsWidget;
