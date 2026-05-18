'use client';

import { payrollStageDescriptions } from '@/data/mockData';
import {
  PayrollStage,
  PayrollStageStatus,
} from '@/domains/paie/cycles/types/payroll';
import clsx from 'clsx';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import React from 'react';

interface StepperProps {
  currentCycle: {
    stageStatuses: Record<PayrollStage, PayrollStageStatus>;
    rejectionReasons?: Partial<Record<PayrollStage, string>>;
  } | null;
  onStageClick?: (stage: PayrollStage) => void;
  compact?: boolean;
}

const getStatusIcon = (status: PayrollStageStatus) => {
  switch (status) {
    case 'completed':
      return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
    case 'in-progress':
      return <Clock className="w-5 h-5 text-amber-500 animate-pulse" />;
    case 'rejected':
      return <XCircle className="w-5 h-5 text-red-500" />;
    case 'blocked':
      return <AlertCircle className="w-5 h-5 text-orange-500" />;
    default:
      return <Clock className="w-5 h-5 text-slate-400" />;
  }
};

const getStatusColor = (status: PayrollStageStatus) => {
  switch (status) {
    case 'completed':
      return 'bg-emerald-100';
    case 'in-progress':
      return 'bg-amber-100';
    case 'rejected':
      return 'bg-red-100';
    case 'blocked':
      return 'bg-orange-100';
    default:
      return 'bg-slate-100';
  }
};

const getStatusTextColor = (status: PayrollStageStatus) => {
  switch (status) {
    case 'completed':
      return 'text-emerald-900';
    case 'in-progress':
      return 'text-amber-900';
    case 'rejected':
      return 'text-red-900';
    case 'blocked':
      return 'text-orange-900';
    default:
      return 'text-slate-900';
  }
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const getLineColor = (status: PayrollStageStatus) => {
  switch (status) {
    case 'completed':
      return 'from-emerald-500';
    case 'in-progress':
      return 'from-amber-500';
    case 'rejected':
      return 'from-red-500';
    default:
      return 'from-slate-300';
  }
};

export const ProcessStepper: React.FC<StepperProps> = ({
  currentCycle,
  onStageClick,
  compact = false,
}) => {
  if (!currentCycle) {
    return (
      <div className="text-slate-500">Aucun cycle de paie sélectionné</div>
    );
  }

  const stages = Object.values(PayrollStage) as PayrollStage[];
  const stageInfo = payrollStageDescriptions;

  if (compact) {
    // Version compacte - barre horizontale
    return (
      <div className="w-full bg-white rounded-lg border border-slate-200 p-6">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900 mb-2">
            Progression du Cycle de Paie
          </h3>
          <div className="flex items-center gap-2">
            {stages.map((stage, idx) => {
              const status = currentCycle.stageStatuses[stage];
              const isCompleted = status === 'completed';
              const isRejected = status === 'rejected';

              return (
                <div
                  key={stage}
                  className="flex items-center"
                  onClick={() => onStageClick?.(stage)}
                >
                  <div
                    className={clsx(
                      'flex items-center justify-center w-8 h-8 rounded-full font-bold text-white text-xs cursor-pointer transition-all',
                      isCompleted && 'bg-emerald-500',
                      isRejected && 'bg-red-500',
                      status === 'in-progress' && 'bg-amber-500',
                      !isCompleted &&
                        !isRejected &&
                        status !== 'in-progress' &&
                        'bg-slate-300'
                    )}
                    title={`Étape ${idx + 1}: ${stageInfo[stage]?.title}`}
                  >
                    {idx + 1}
                  </div>
                  {idx < stages.length - 1 && (
                    <div
                      className={clsx(
                        'h-1 w-2 mx-1',
                        isCompleted ? 'bg-emerald-500' : 'bg-slate-300'
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Légende */}
        <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
            <span className="text-slate-600">Complétée</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-amber-500 rounded-full animate-pulse"></div>
            <span className="text-slate-600">En cours</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span className="text-slate-600">Rejetée</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-slate-300 rounded-full"></div>
            <span className="text-slate-600">En attente</span>
          </div>
        </div>
      </div>
    );
  }

  // Version détaillée - liste complète
  return (
    <div className="w-full bg-white rounded-lg border border-slate-200 overflow-hidden">
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-4">
        <h2 className="text-white font-bold text-lg">
          Processus de Paie - 14 Étapes BPMN Lean
        </h2>
        <p className="text-slate-300 text-sm mt-1">CNX 4.0 / Méthode BPMN</p>
      </div>

      <div className="p-6">
        <div className="space-y-3">
          {stages.map((stage, idx) => {
            const status = currentCycle.stageStatuses[stage];
            const info = stageInfo[stage];
            const rejectionReason = currentCycle.rejectionReasons?.[stage];

            return (
              <div key={stage}>
                <div
                  className={clsx(
                    'flex items-start gap-4 p-4 rounded-lg border-2 transition-all cursor-pointer',
                    status === 'completed' &&
                      'border-emerald-300 bg-emerald-50 hover:shadow-md',
                    status === 'in-progress' &&
                      'border-amber-300 bg-amber-50 hover:shadow-md',
                    status === 'rejected' &&
                      'border-red-300 bg-red-50 hover:shadow-md',
                    status === 'blocked' &&
                      'border-orange-300 bg-orange-50 hover:shadow-md',
                    status === 'pending' &&
                      'border-slate-200 bg-slate-50 hover:shadow-md'
                  )}
                  onClick={() => onStageClick?.(stage)}
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-white border-2 border-current flex-shrink-0">
                    <span className={clsx('font-bold text-sm')}>{idx + 1}</span>
                  </div>

                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {info?.title}
                        </h3>
                        <p className="text-sm text-slate-600 mt-1">
                          {info?.description}
                        </p>
                        <p className="text-xs text-slate-500 mt-2">
                          Responsable:{' '}
                          <span className="font-semibold">
                            {info?.responsibleRole
                              ?.replace(/_/g, ' ')
                              .toUpperCase()}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {getStatusIcon(status)}
                        <span
                          className={clsx(
                            'text-xs font-semibold px-2 py-1 rounded',
                            getStatusColor(status),
                            getStatusTextColor(status)
                          )}
                        >
                          {status === 'completed' && '✓ Complétée'}
                          {status === 'in-progress' && '⟳ En cours'}
                          {status === 'rejected' && '✗ Rejetée'}
                          {status === 'blocked' && '⊘ Bloquée'}
                          {status === 'pending' && '⊘ En attente'}
                        </span>
                      </div>
                    </div>

                    {rejectionReason && (
                      <div className="mt-3 p-3 bg-red-100 border border-red-300 rounded text-red-800 text-sm">
                        <strong>Motif du rejet:</strong> {rejectionReason}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Résumé */}
      <div className="bg-slate-50 border-t border-slate-200 px-6 py-4">
        <div className="grid grid-cols-4 gap-4">
          <div>
            <div className="text-sm text-slate-600">Complétées</div>
            <div className="text-2xl font-bold text-emerald-600">
              {
                stages.filter(
                  (s) => currentCycle.stageStatuses[s] === 'completed'
                ).length
              }
            </div>
          </div>
          <div>
            <div className="text-sm text-slate-600">En cours</div>
            <div className="text-2xl font-bold text-amber-600">
              {
                stages.filter(
                  (s) => currentCycle.stageStatuses[s] === 'in-progress'
                ).length
              }
            </div>
          </div>
          <div>
            <div className="text-sm text-slate-600">Rejetées</div>
            <div className="text-2xl font-bold text-red-600">
              {
                stages.filter(
                  (s) => currentCycle.stageStatuses[s] === 'rejected'
                ).length
              }
            </div>
          </div>
          <div>
            <div className="text-sm text-slate-600">En attente</div>
            <div className="text-2xl font-bold text-slate-600">
              {
                stages.filter(
                  (s) => currentCycle.stageStatuses[s] === 'pending'
                ).length
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProcessStepper;
