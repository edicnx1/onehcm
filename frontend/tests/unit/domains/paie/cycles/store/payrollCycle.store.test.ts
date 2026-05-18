import { describe, it, expect, beforeEach } from '@jest/globals';
import { PayrollStage, PayrollStageStatus } from '@/domains/paie/cycles/types/payroll';
import { usePayrollCycleStore } from '@/domains/paie/cycles/store/payrollCycle.store';

/**
 * Helper pour créer un stageStatuses complet
 */
const createStageStatuses = (
  overrides: Partial<Record<PayrollStage, PayrollStageStatus>> = {}
): Record<PayrollStage, PayrollStageStatus> => {
  const stages = Object.values(PayrollStage);
  const statusMap: Record<PayrollStage, PayrollStageStatus> = {} as Record<PayrollStage, PayrollStageStatus>;
  
  stages.forEach((stage) => {
    statusMap[stage] = overrides[stage] || 'pending';
  });
  
  return statusMap;
};

/**
 * Tests unitaires pour le store payrollCycle
 * Tests des getters/setters et de la logique métier
 */
describe('PayrollCycleStore', () => {
  beforeEach(() => {
    // Réinitialiser le store avant chaque test
    usePayrollCycleStore.setState({
      currentCycle: null,
      cycles: [],
    });
  });

  describe('setCurrentCycle', () => {
    it('devrait définir le cycle courant', () => {
      const mockCycle = {
        id: 'cycle_2026_03',
        month: 3,
        year: 2026,
        cycleKey: '2026-03',
        status: 'processing' as const,
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-03-31'),
        createdAt: new Date('2026-02-25'),
        updatedAt: new Date('2026-03-15'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses({
          [PayrollStage.STAGE_1]: 'completed',
          [PayrollStage.STAGE_2]: 'completed',
        }),
      };

      usePayrollCycleStore.getState().setCurrentCycle(mockCycle);

      const state = usePayrollCycleStore.getState();
      expect(state.currentCycle).toEqual(mockCycle);
    });
  });

  describe('addCycle', () => {
    it('devrait ajouter un cycle à la liste et le définir comme courant', () => {
      const mockCycle = {
        id: 'cycle_2026_04',
        month: 4,
        year: 2026,
        cycleKey: '2026-04',
        status: 'draft' as const,
        startDate: new Date('2026-04-01'),
        endDate: new Date('2026-04-30'),
        createdAt: new Date('2026-03-25'),
        updatedAt: new Date('2026-03-25'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses(),
      };

      usePayrollCycleStore.getState().addCycle(mockCycle);

      const state = usePayrollCycleStore.getState();
      expect(state.cycles).toHaveLength(1);
      expect(state.cycles[0]).toEqual(mockCycle);
      expect(state.currentCycle).toEqual(mockCycle);
    });

    it('devrait conserver les cycles existants lors de l\'ajout', () => {
      const cycle1 = {
        id: 'cycle_2026_03',
        month: 3,
        year: 2026,
        cycleKey: '2026-03',
        status: 'completed' as const,
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-03-31'),
        createdAt: new Date('2026-02-25'),
        updatedAt: new Date('2026-03-31'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses(),
      };

      const cycle2 = {
        id: 'cycle_2026_04',
        month: 4,
        year: 2026,
        cycleKey: '2026-04',
        status: 'draft' as const,
        startDate: new Date('2026-04-01'),
        endDate: new Date('2026-04-30'),
        createdAt: new Date('2026-03-25'),
        updatedAt: new Date('2026-03-25'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses(),
      };

      usePayrollCycleStore.getState().addCycle(cycle1);
      usePayrollCycleStore.getState().addCycle(cycle2);

      const state = usePayrollCycleStore.getState();
      expect(state.cycles).toHaveLength(2);
      expect(state.cycles[0]).toEqual(cycle1);
      expect(state.cycles[1]).toEqual(cycle2);
    });
  });

  describe('updateCycleStage', () => {
    it('devrait mettre à jour le statut d\'une étape du cycle courant', () => {
      const mockCycle = {
        id: 'cycle_2026_03',
        month: 3,
        year: 2026,
        cycleKey: '2026-03',
        status: 'processing' as const,
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-03-31'),
        createdAt: new Date('2026-02-25'),
        updatedAt: new Date('2026-03-15'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses({
          [PayrollStage.STAGE_1]: 'completed',
          [PayrollStage.STAGE_2]: 'pending',
        }),
      };

      usePayrollCycleStore.getState().setCurrentCycle(mockCycle);
      usePayrollCycleStore
        .getState()
        .updateCycleStage('cycle_2026_03', PayrollStage.STAGE_2, 'completed');

      const state = usePayrollCycleStore.getState();
      expect(state.currentCycle?.stageStatuses[PayrollStage.STAGE_2]).toBe(
        'completed'
      );
      expect(state.currentCycle?.updatedAt).toBeInstanceOf(Date);
    });

    it('devrait ajouter une raison de rejet lors du rejet d\'une étape', () => {
      const mockCycle = {
        id: 'cycle_2026_03',
        month: 3,
        year: 2026,
        cycleKey: '2026-03',
        status: 'processing' as const,
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-03-31'),
        createdAt: new Date('2026-02-25'),
        updatedAt: new Date('2026-03-15'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses({
          [PayrollStage.STAGE_1]: 'completed',
          [PayrollStage.STAGE_2]: 'in-progress',
        }),
      };

      usePayrollCycleStore.getState().setCurrentCycle(mockCycle);
      usePayrollCycleStore
        .getState()
        .updateCycleStage(
          'cycle_2026_03',
          PayrollStage.STAGE_2,
          'rejected',
          'Données incomplètes'
        );

      const state = usePayrollCycleStore.getState();
      expect(state.currentCycle?.stageStatuses[PayrollStage.STAGE_2]).toBe(
        'rejected'
      );
      expect(state.currentCycle?.rejectionReasons?.[PayrollStage.STAGE_2]).toBe(
        'Données incomplètes'
      );
    });

    it('devrait mettre à jour le cycle dans la liste des cycles', () => {
      const mockCycle = {
        id: 'cycle_2026_03',
        month: 3,
        year: 2026,
        cycleKey: '2026-03',
        status: 'processing' as const,
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-03-31'),
        createdAt: new Date('2026-02-25'),
        updatedAt: new Date('2026-03-15'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses({
          [PayrollStage.STAGE_1]: 'completed',
          [PayrollStage.STAGE_2]: 'pending',
        }),
      };

      usePayrollCycleStore.getState().addCycle(mockCycle);
      usePayrollCycleStore
        .getState()
        .updateCycleStage('cycle_2026_03', PayrollStage.STAGE_2, 'completed');

      const state = usePayrollCycleStore.getState();
      const updatedCycle = state.cycles.find((c) => c.id === 'cycle_2026_03');
      expect(updatedCycle?.stageStatuses[PayrollStage.STAGE_2]).toBe(
        'completed'
      );
    });
  });

  describe('advanceCycleStage', () => {
    it('devrait avancer à la prochaine étape en attente', () => {
      const mockCycle = {
        id: 'cycle_2026_03',
        month: 3,
        year: 2026,
        cycleKey: '2026-03',
        status: 'processing' as const,
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-03-31'),
        createdAt: new Date('2026-02-25'),
        updatedAt: new Date('2026-03-15'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses({
          [PayrollStage.STAGE_1]: 'completed',
          [PayrollStage.STAGE_2]: 'completed',
          [PayrollStage.STAGE_3]: 'in-progress',
          [PayrollStage.STAGE_4]: 'pending',
        }),
      };

      usePayrollCycleStore.getState().setCurrentCycle(mockCycle);
      usePayrollCycleStore.getState().advanceCycleStage('cycle_2026_03');

      const state = usePayrollCycleStore.getState();
      expect(state.currentCycle?.stageStatuses[PayrollStage.STAGE_3]).toBe(
        'completed'
      );
    });

    it("ne devrait rien faire si le cycle courant n'est pas le bon", () => {
      const mockCycle = {
        id: 'cycle_2026_03',
        month: 3,
        year: 2026,
        cycleKey: '2026-03',
        status: 'processing' as const,
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-03-31'),
        createdAt: new Date('2026-02-25'),
        updatedAt: new Date('2026-03-15'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses({
          [PayrollStage.STAGE_1]: 'completed',
          [PayrollStage.STAGE_2]: 'pending',
        }),
      };

      usePayrollCycleStore.getState().setCurrentCycle(mockCycle);
      usePayrollCycleStore.getState().advanceCycleStage('cycle_2026_04'); // Mauvais ID

      const state = usePayrollCycleStore.getState();
      expect(state.currentCycle?.stageStatuses[PayrollStage.STAGE_2]).toBe(
        'pending'
      );
    });
  });

  describe('rejectCycleStage', () => {
    it('devrait rejeter une étape avec une raison', () => {
      const mockCycle = {
        id: 'cycle_2026_03',
        month: 3,
        year: 2026,
        cycleKey: '2026-03',
        status: 'processing' as const,
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-03-31'),
        createdAt: new Date('2026-02-25'),
        updatedAt: new Date('2026-03-15'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses({
          [PayrollStage.STAGE_1]: 'completed',
          [PayrollStage.STAGE_2]: 'in-progress',
        }),
      };

      usePayrollCycleStore.getState().setCurrentCycle(mockCycle);
      usePayrollCycleStore
        .getState()
        .rejectCycleStage(
          'cycle_2026_03',
          PayrollStage.STAGE_2,
          'Erreur de validation'
        );

      const state = usePayrollCycleStore.getState();
      expect(state.currentCycle?.stageStatuses[PayrollStage.STAGE_2]).toBe(
        'rejected'
      );
      expect(state.currentCycle?.rejectionReasons?.[PayrollStage.STAGE_2]).toBe(
        'Erreur de validation'
      );
    });

    it('devrait mettre à jour la date de modification lors du rejet', () => {
      const mockCycle = {
        id: 'cycle_2026_03',
        month: 3,
        year: 2026,
        cycleKey: '2026-03',
        status: 'processing' as const,
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-03-31'),
        createdAt: new Date('2026-02-25'),
        updatedAt: new Date('2026-03-15'),
        createdBy: 'user_2',
        stageStatuses: createStageStatuses({
          [PayrollStage.STAGE_1]: 'completed',
          [PayrollStage.STAGE_2]: 'in-progress',
        }),
      };

      const originalUpdatedAt = mockCycle.updatedAt;
      usePayrollCycleStore.getState().setCurrentCycle(mockCycle);
      
      usePayrollCycleStore.getState().rejectCycleStage(
        'cycle_2026_03',
        PayrollStage.STAGE_2,
        'Erreur'
      );

      const state = usePayrollCycleStore.getState();
      expect(state.currentCycle?.updatedAt.getTime()).toBeGreaterThanOrEqual(
        originalUpdatedAt.getTime()
      );
    });
  });
});
