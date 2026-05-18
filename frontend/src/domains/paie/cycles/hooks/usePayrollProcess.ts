import { usePayrollCycleStore } from '@/domains/paie/cycles/store';
import { PayrollStage, PreBulletin } from '@/domains/paie/cycles/types/payroll';
import { useCallback, useEffect, useState } from 'react';

interface UsePayrollProcessResult {
  currentStage: PayrollStage | null;
  cycleProgress: number;
  isProcessing: boolean;
  canAdvance: boolean;
  startProcessing: () => Promise<void>;
  advanceStage: () => Promise<void>;
  rejectStage: (reason: string) => Promise<void>;
  getStageProgress: () => {
    completed: number;
    total: number;
  };
}

/**
 * Hook pour simuler le processus de paie BPMN à 14 étapes
 * Gère l'avancement, les rejets, et les validations
 */
export const usePayrollProcess = (cycleId: string): UsePayrollProcessResult => {
  const { currentCycle, updateCycleStage, advanceCycleStage } =
    usePayrollCycleStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStage, setCurrentStage] = useState<PayrollStage | null>(null);

  // Récupérer l'étape courante
  useEffect(() => {
    if (currentCycle && currentCycle.id === cycleId) {
      const stages = Object.values(PayrollStage);
      for (const stage of stages) {
        const status = currentCycle.stageStatuses[stage];
        if (status === 'in-progress') {
          setCurrentStage(stage);
          return;
        }
        if (status !== 'completed' && status !== 'rejected') {
          setCurrentStage(stage);
          return;
        }
      }
      // Si tout est complété
      const allCompleted = stages.every(
        (s) => currentCycle.stageStatuses[s] === 'completed'
      );
      if (allCompleted) {
        setCurrentStage(null);
      }
    }
  }, [currentCycle, cycleId]);

  // Simuler le traitement d'une étape
  const startProcessing = useCallback(async () => {
    if (!currentStage) return;

    setIsProcessing(true);
    try {
      // Simulation du traitement (2-3 secondes)
      await new Promise((resolve) =>
        setTimeout(resolve, 2000 + Math.random() * 1000)
      );

      updateCycleStage(cycleId, currentStage, 'in-progress');
    } finally {
      setIsProcessing(false);
    }
  }, [currentStage, cycleId, updateCycleStage]);

  // Avancer à l'étape suivante
  const advanceStage = useCallback(async () => {
    if (!currentStage) return;

    setIsProcessing(true);
    try {
      // Simulation de validation (1-2 secondes)
      await new Promise((resolve) =>
        setTimeout(resolve, 1000 + Math.random() * 1000)
      );

      // Marquer l'étape actuelle comme complétée
      updateCycleStage(cycleId, currentStage, 'completed');

      // Avancer au cycle suivant
      advanceCycleStage(cycleId);
    } finally {
      setIsProcessing(false);
    }
  }, [currentStage, cycleId, updateCycleStage, advanceCycleStage]);

  // Rejet d'étape avec boucle de retour
  const rejectStage = useCallback(
    async (reason: string) => {
      if (!currentStage) return;

      setIsProcessing(true);
      try {
        await new Promise((resolve) => setTimeout(resolve, 1000));

        updateCycleStage(cycleId, currentStage, 'rejected', reason);

        // Retour à la saisie (STAGE_3) si on est après
        const stageNumber = parseInt(currentStage.split('_')[1]);
        if (stageNumber > 3) {
          updateCycleStage(cycleId, PayrollStage.STAGE_3, 'pending');
        }
      } finally {
        setIsProcessing(false);
      }
    },
    [currentStage, cycleId, updateCycleStage]
  );

  // Calculer la progression
  const getStageProgress = useCallback(() => {
    if (!currentCycle) return { completed: 0, total: 14 };

    const stages = Object.values(PayrollStage);
    const completed = stages.filter(
      (s) => currentCycle.stageStatuses[s] === 'completed'
    ).length;

    return {
      completed,
      total: stages.length,
    };
  }, [currentCycle]);

  const progress = getStageProgress();
  const cycleProgress = Math.round((progress.completed / progress.total) * 100);
  const canAdvance =
    currentStage !== null &&
    currentCycle?.stageStatuses[currentStage] !== 'rejected';

  return {
    currentStage,
    cycleProgress,
    isProcessing,
    canAdvance,
    startProcessing,
    advanceStage,
    rejectStage,
    getStageProgress,
  };
};

/**
 * Hook pour obtenir les informations complètes sur une étape
 */
export const usePayrollStageInfo = (stage: PayrollStage | null) => {
  const stageNumber = stage ? parseInt(stage.split('_')[1]) : 0;

  return {
    stageNumber,
    totalStages: 14,
    isFirstStage: stageNumber === 1,
    isLastStage: stageNumber === 14,
  };
};

/**
 * Hook pour accéder aux pré-bulletins et simulations
 */
export const usePayrollSimulation = (cycleId: string) => {
  const [bulletins, setBulletins] = useState<PreBulletin[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _setBulletins = setBulletins;

  const runPayrollEngine = useCallback(async () => {
    setIsSimulating(true);
    try {
      // Simulation de l'exécution du moteur de paie (3-5 secondes)
      await new Promise((resolve) =>
        setTimeout(resolve, 3000 + Math.random() * 2000)
      );

      // Générer des pré-bulletins fictifs
      // Dans une vraie app, ce serait un appel API
      console.log('Moteur de paie exécuté pour le cycle', cycleId);
    } finally {
      setIsSimulating(false);
    }
  }, [cycleId]);

  return {
    bulletins,
    isSimulating,
    runPayrollEngine,
  };
};
