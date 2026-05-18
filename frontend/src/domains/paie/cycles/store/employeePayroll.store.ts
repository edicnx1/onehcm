import {
  EmployeeVariables,
  ValidationError,
} from '@/domains/paie/cycles/types/payroll';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Fonction de validation des cohérences métier
 */
const validatePayrollVariable = (
  variable: EmployeeVariables
): ValidationError[] => {
  const errors: ValidationError[] = [];

  // Validation des heures de travail
  if (variable.regularHours > 168) {
    errors.push({
      field: 'regularHours',
      message: 'Les heures régulières ne peuvent pas dépasser 168 heures/mois',
      severity: 'error',
    });
  }

  if (variable.overtimeHours > 60) {
    errors.push({
      field: 'overtimeHours',
      message:
        'Les heures supplémentaires dépassent la limite recommandée de 60h',
      severity: 'warning',
      suggestedValue: 30,
    });
  }

  // Validation des congés
  const totalLeaveDays =
    variable.sickLeaveDays + variable.unpaidLeaveDays + variable.paidLeaveDays;

  if (totalLeaveDays > 31) {
    errors.push({
      field: 'leaveDays',
      message: 'Le total des congés dépasse 31 jours',
      severity: 'error',
    });
  }

  // Validation des montants
  if (variable.bonusAmount < 0) {
    errors.push({
      field: 'bonusAmount',
      message: 'Le montant du bonus ne peut pas être négatif',
      severity: 'error',
    });
  }

  if (variable.deductionAmount < 0) {
    errors.push({
      field: 'deductionAmount',
      message: 'Le montant de la déduction ne peut pas être négatif',
      severity: 'error',
    });
  }

  return errors;
};

/**
 * Store pour la gestion des variables employés et validation
 */
interface EmployeePayrollState {
  variables: EmployeeVariables[];
  setVariables: (variables: EmployeeVariables[]) => void;
  updateVariable: (
    variableId: string,
    updates: Partial<EmployeeVariables>
  ) => void;
  addValidationError: (variableId: string, error: ValidationError) => void;
  clearValidationErrors: (variableId: string) => void;
  validateVariable: (variable: EmployeeVariables) => ValidationError[];
  getVariableById: (id: string) => EmployeeVariables | undefined;
}

export const useEmployeePayrollStore = create<EmployeePayrollState>()(
  persist(
    (set, get) => ({
      variables: [],
      setVariables: (variables) => set({ variables }),
      updateVariable: (variableId, updates) =>
        set((state) => ({
          variables: state.variables.map((v) =>
            v.id === variableId
              ? {
                  ...v,
                  ...updates,
                  lastModifiedAt: new Date(),
                  validationStatus: 'pending',
                }
              : v
          ),
        })),
      addValidationError: (variableId, error) =>
        set((state) => ({
          variables: state.variables.map((v) =>
            v.id === variableId
              ? {
                  ...v,
                  validationErrors: [...(v.validationErrors || []), error],
                }
              : v
          ),
        })),
      clearValidationErrors: (variableId) =>
        set((state) => ({
          variables: state.variables.map((v) =>
            v.id === variableId ? { ...v, validationErrors: [] } : v
          ),
        })),
      validateVariable: (variable) => {
        const errors = validatePayrollVariable(variable);
        set((state) => ({
          variables: state.variables.map((v) =>
            v.id === variable.id
              ? {
                  ...v,
                  validationErrors: errors,
                  validationStatus: errors.some((e) => e.severity === 'error')
                    ? 'invalid'
                    : errors.length > 0
                      ? 'warning'
                      : 'valid',
                }
              : v
          ),
        }));
        return errors;
      },
      getVariableById: (id) => {
        const state = get();
        return state.variables.find((v) => v.id === id);
      },
    }),
    {
      name: 'employee-payroll-store',
    }
  )
);
