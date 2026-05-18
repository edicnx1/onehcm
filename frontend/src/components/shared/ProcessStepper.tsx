'use client';

import { payrollStageDescriptions } from '@/data/mockData';
import {
  PayrollCycle,
  PayrollStage,
} from '@/domains/paie/cycles/types/payroll';
import { CheckCircle, Circle } from 'lucide-react';
import React from 'react';

interface Step {
  id: string;
  label: string;
  status: 'completed' | 'in-progress' | 'pending' | 'rejected';
}

interface ProcessStepperProps {
  currentCycle?: PayrollCycle;
  compact?: boolean;
  steps?: Step[];
}

export const ProcessStepper: React.FC<ProcessStepperProps> = ({
  currentCycle,
  compact = false,
  steps: providedSteps,
}) => {
  // Si currentCycle est fourni, générer les steps à partir de stageStatuses
  const steps =
    providedSteps ||
    (currentCycle
      ? Object.values(PayrollStage).map((stage) => {
          const status =
            currentCycle.stageStatuses?.[
              stage as keyof typeof currentCycle.stageStatuses
            ] || 'pending';
          const description =
            payrollStageDescriptions[
              stage as keyof typeof payrollStageDescriptions
            ];
          return {
            id: stage,
            label: description?.title || stage,
            status: status as
              | 'completed'
              | 'in-progress'
              | 'pending'
              | 'rejected',
          };
        })
      : []);

  return (
    <div
      className={`flex items-center justify-between w-full ${compact ? 'scale-90' : ''}`}
    >
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center flex-1">
          <div className="flex flex-col items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                step.status === 'completed'
                  ? 'bg-green-500 text-white'
                  : step.status === 'in-progress'
                    ? 'bg-blue-500 text-white'
                    : step.status === 'rejected'
                      ? 'bg-red-500 text-white'
                      : 'bg-gray-200 text-gray-500'
              }`}
            >
              {step.status === 'completed' ? (
                <CheckCircle size={16} />
              ) : (
                <Circle size={16} />
              )}
            </div>
            {!compact && (
              <span className="text-xs mt-1 text-center">{step.label}</span>
            )}
          </div>
          {index < steps.length - 1 && (
            <div className="flex-1 h-0.5 bg-gray-200 mx-2" />
          )}
        </div>
      ))}
    </div>
  );
};
