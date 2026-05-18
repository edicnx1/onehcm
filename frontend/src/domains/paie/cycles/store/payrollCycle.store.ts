import { mockCurrentCycle } from '@/data/mockData';
import {
  PayrollCycle,
  PayrollStage,
  PayrollStageStatus,
} from '@/domains/paie/cycles/types/payroll';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Store pour la gestion des cycles de paie
 */
interface PayrollCycleState {
  currentCycle: PayrollCycle | null;
  cycles: PayrollCycle[];
  setCurrentCycle: (cycle: PayrollCycle) => void;
  addCycle: (cycle: PayrollCycle) => void;
  updateCycleStage: (
    cycleId: string,
    stage: PayrollStage,
    status: PayrollStageStatus,
    rejectionReason?: string
  ) => void;
  advanceCycleStage: (cycleId: string) => void;
  rejectCycleStage: (
    cycleId: string,
    stage: PayrollStage,
    reason: string
  ) => void;
}

export const usePayrollCycleStore = create<PayrollCycleState>()(
  persist(
    (set) => ({
      currentCycle: mockCurrentCycle,
      cycles: [mockCurrentCycle],
      setCurrentCycle: (cycle) => set({ currentCycle: cycle }),
      addCycle: (cycle) =>
        set((state) => ({
          cycles: [...state.cycles, cycle],
          currentCycle: cycle,
        })),
      updateCycleStage: (cycleId, stage, status, rejectionReason) =>
        set((state) => {
          const updateCycleWithStage = (cycle: PayrollCycle): PayrollCycle => ({
            ...cycle,
            stageStatuses: {
              ...cycle.stageStatuses,
              [stage]: status,
            },
            rejectionReasons: rejectionReason
              ? {
                  ...(cycle.rejectionReasons || {}),
                  [stage]: rejectionReason,
                }
              : cycle.rejectionReasons || {},
            updatedAt: new Date(),
          });

          return {
            currentCycle:
              state.currentCycle?.id === cycleId
                ? updateCycleWithStage(state.currentCycle)
                : state.currentCycle,
            cycles: state.cycles.map((cycle) =>
              cycle.id === cycleId ? updateCycleWithStage(cycle) : cycle
            ),
          };
        }),
      advanceCycleStage: (cycleId) =>
        set((state) => {
          if (!state.currentCycle || state.currentCycle.id !== cycleId) {
            return state;
          }

          const stages = Object.values(PayrollStage);
          let nextStage: PayrollStage | null = null;

          for (const stage of stages) {
            if (state.currentCycle.stageStatuses[stage] !== 'completed') {
              nextStage = stage;
              break;
            }
          }

          if (!nextStage) return state;

          return {
            currentCycle: {
              ...state.currentCycle,
              stageStatuses: {
                ...state.currentCycle.stageStatuses,
                [nextStage]: 'completed',
              },
              updatedAt: new Date(),
            },
          };
        }),
      rejectCycleStage: (cycleId, stage, reason) =>
        set((state) => {
          const rejectStageInCycle = (cycle: PayrollCycle): PayrollCycle => ({
            ...cycle,
            stageStatuses: {
              ...cycle.stageStatuses,
              [stage]: 'rejected',
            },
            rejectionReasons: {
              ...(cycle.rejectionReasons || {}),
              [stage]: reason,
            },
            updatedAt: new Date(),
          });

          return {
            currentCycle:
              state.currentCycle?.id === cycleId
                ? rejectStageInCycle(state.currentCycle)
                : state.currentCycle,
            cycles: state.cycles.map((cycle) =>
              cycle.id === cycleId ? rejectStageInCycle(cycle) : cycle
            ),
          };
        }),
    }),
    {
      name: 'payroll-cycle-store',
    }
  )
);
