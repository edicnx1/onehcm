'use client';

import { Button } from '@/components/ui/button';
import { useEmployeePayrollStore } from '@/domains/paie/cycles/store';
import { EmployeeVariables } from '@/domains/paie/cycles/types/payroll';
import clsx from 'clsx';
import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import React, { useState } from 'react';

interface EVAGridProps {
  variables: EmployeeVariables[];
  employees: Array<{
    id: string;
    firstName: string;
    lastName: string;
    name: string;
    email: string;
    department: string;
    position: string;
  }>;
  onSave?: () => void;
  readOnly?: boolean;
}

/**
 * Composant DataGrid interactif pour la saisie EVA
 * Avec validation temps réel et indicateurs de cohérence
 */
export const EVADataGrid: React.FC<EVAGridProps> = ({
  variables,
  employees,
  onSave,
  readOnly = false,
}) => {
  const { updateVariable, validateVariable } = useEmployeePayrollStore();
  const [selectedVariableId, setSelectedVariableId] = useState<string | null>(
    null
  );

  const handleFieldChange = (
    variableId: string,
    field: keyof Omit<
      EmployeeVariables,
      | 'validationErrors'
      | 'lastModifiedBy'
      | 'lastModifiedAt'
      | 'submittedAt'
      | 'submittedBy'
      | 'id'
      | 'employeeId'
      | 'cycleId'
      | 'validationStatus'
    >,
    value: number
  ) => {
    const variable = variables.find((v) => v.id === variableId);
    if (!variable) return;

    const updated = { ...variable, [field]: value };
    updateVariable(variableId, {
      [field]: value,
    } as Partial<EmployeeVariables>);
    validateVariable(updated);
  };

  const getRowStatusColor = (validationStatus: string): string => {
    switch (validationStatus) {
      case 'valid':
        return 'bg-emerald-50 border-l-4 border-emerald-500';
      case 'invalid':
        return 'bg-red-50 border-l-4 border-red-500';
      case 'warning':
        return 'bg-amber-50 border-l-4 border-amber-500';
      default:
        return 'bg-slate-50 border-l-4 border-slate-300';
    }
  };

  const getStatusIcon = (validationStatus: string) => {
    switch (validationStatus) {
      case 'valid':
        return <CheckCircle2 className="text-emerald-600" size={18} />;
      case 'invalid':
        return <AlertCircle className="text-red-600" size={18} />;
      case 'warning':
        return <AlertTriangle className="text-amber-600" size={18} />;
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-slate-900 to-slate-800 text-white">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-bold">Employé</th>
              <th className="px-4 py-3 text-left text-sm font-bold">
                Heures Reg.
              </th>
              <th className="px-4 py-3 text-left text-sm font-bold">
                H. Supp.
              </th>
              <th className="px-4 py-3 text-left text-sm font-bold">Bonus</th>
              <th className="px-4 py-3 text-left text-sm font-bold">
                Déductions
              </th>
              <th className="px-4 py-3 text-left text-sm font-bold">
                Congés (j)
              </th>
              <th className="px-4 py-3 text-left text-sm font-bold">Status</th>
              <th className="px-4 py-3 text-left text-sm font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {variables.map((variable) => {
              const employee = employees.find(
                (e) => e.id === variable.employeeId
              );

              return (
                <tr
                  key={variable.id}
                  className={clsx(
                    'transition-colors hover:bg-opacity-50',
                    getRowStatusColor(variable.validationStatus)
                  )}
                >
                  <td className="px-4 py-3 font-medium text-slate-900">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-slate-300 rounded-full flex items-center justify-center text-xs font-bold">
                        {employee?.firstName?.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">
                          {employee?.firstName} {employee?.lastName}
                        </p>
                        <p className="text-xs text-slate-600">
                          {employee?.position}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      value={variable.regularHours}
                      onChange={(e) =>
                        handleFieldChange(
                          variable.id,
                          'regularHours',
                          parseFloat(e.target.value)
                        )
                      }
                      disabled={readOnly}
                      className="w-20 px-2 py-1 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      value={variable.overtimeHours}
                      onChange={(e) =>
                        handleFieldChange(
                          variable.id,
                          'overtimeHours',
                          parseFloat(e.target.value)
                        )
                      }
                      disabled={readOnly}
                      className={clsx(
                        'w-20 px-2 py-1 border rounded text-sm',
                        variable.overtimeHours > 60
                          ? 'border-amber-300 bg-amber-50 focus:ring-amber-500'
                          : 'border-slate-300 focus:ring-blue-500'
                      )}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      value={variable.bonusAmount}
                      onChange={(e) =>
                        handleFieldChange(
                          variable.id,
                          'bonusAmount',
                          parseFloat(e.target.value)
                        )
                      }
                      disabled={readOnly}
                      className="w-24 px-2 py-1 border border-slate-300 rounded text-sm"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      value={variable.deductionAmount}
                      onChange={(e) =>
                        handleFieldChange(
                          variable.id,
                          'deductionAmount',
                          parseFloat(e.target.value)
                        )
                      }
                      disabled={readOnly}
                      className="w-24 px-2 py-1 border border-slate-300 rounded text-sm"
                    />
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span className="inline-block px-2 py-1 bg-slate-100 rounded text-slate-700 font-medium">
                      {variable.sickLeaveDays +
                        variable.unpaidLeaveDays +
                        variable.paidLeaveDays}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(variable.validationStatus)}
                      <span className="text-xs font-semibold text-slate-600">
                        {variable.validationStatus === 'valid' && '✓ Valide'}
                        {variable.validationStatus === 'invalid' && '✗ Erreur'}
                        {variable.validationStatus === 'warning' && '⚠ Alerte'}
                        {variable.validationStatus === 'pending' && '▬ Pending'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() =>
                        setSelectedVariableId(
                          selectedVariableId === variable.id
                            ? null
                            : variable.id
                        )
                      }
                      className="text-blue-600 hover:text-blue-900 text-sm font-medium"
                    >
                      Details
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Panneau de détails */}
      {selectedVariableId && (
        <div className="border-t border-slate-200 p-4 bg-slate-50">
          {(() => {
            const selected = variables.find((v) => v.id === selectedVariableId);
            if (!selected) return null;

            return (
              <div className="space-y-4">
                <h4 className="font-bold text-slate-900">
                  Erreurs & Avertissements
                </h4>

                {selected.validationErrors &&
                selected.validationErrors.length > 0 ? (
                  <div className="space-y-2">
                    {selected.validationErrors.map((error, idx) => (
                      <div
                        key={idx}
                        className={clsx(
                          'flex items-start gap-3 p-3 rounded-lg',
                          error.severity === 'error'
                            ? 'bg-red-100 border border-red-300'
                            : 'bg-amber-100 border border-amber-300'
                        )}
                      >
                        <div className="flex-shrink-0 mt-0.5">
                          {error.severity === 'error' ? (
                            <AlertCircle className="text-red-600" size={18} />
                          ) : (
                            <AlertTriangle
                              className="text-amber-600"
                              size={18}
                            />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm text-slate-900">
                            {error.field}
                          </p>
                          <p className="text-sm text-slate-600">
                            {error.message}
                          </p>
                          {error.suggestedValue !== undefined && (
                            <p className="text-xs text-slate-600 mt-1">
                              Valeur suggérée: {error.suggestedValue}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-slate-600 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                    ✓ Toutes les validations réussies
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Pied de page avec actions */}
      {!readOnly && (
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex justify-end gap-3">
          <Button variant="outline">Annuler</Button>
          <Button className="bg-blue-600 hover:bg-blue-700" onClick={onSave}>
            Enregistrer les modifications
          </Button>
        </div>
      )}
    </div>
  );
};

export default EVADataGrid;
