'use client';

import { Button } from '@/components/ui/button';
import { PreBulletin } from '@/domains/paie/cycles/types/payroll';
import { Download, Printer, X } from 'lucide-react';
import React from 'react';

interface BulletinViewerProps {
  bulletin: PreBulletin | null;
  employeeName: string;
  onClose?: () => void;
}

/**
 * Visionneuse de pré-bulletin - Simule un PDF de bulletin de paie
 */
export const BulletinViewer: React.FC<BulletinViewerProps> = ({
  bulletin,
  employeeName,
  onClose,
}) => {
  if (!bulletin) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header du modal */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            Bulletin de Paie - Prévisualisation
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Contenu du bulletin */}
        <div className="flex-1 overflow-y-auto p-8 bg-white">
          {/* En-tête du bulletin */}
          <div className="border-b-2 border-slate-300 pb-6 mb-6">
            <h1 className="text-3xl font-bold text-slate-900">SEEG</h1>
            <p className="text-sm text-slate-600">
              Société d&apos;Energie et d&apos;Eau du Gabon
            </p>
            <h2 className="text-xl font-bold text-slate-900 mt-4">
              BULLETIN DE PAIE
            </h2>
          </div>

          {/* Informations employé */}
          <div className="grid grid-cols-2 gap-8 mb-6 p-4 bg-slate-50 rounded-lg">
            <div>
              <p className="text-xs font-bold text-slate-600 uppercase">
                Employé
              </p>
              <p className="text-lg font-bold text-slate-900">{employeeName}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-600 uppercase">
                Période
              </p>
              <p className="text-lg font-bold text-slate-900">
                {new Date(bulletin.generatedAt).toLocaleDateString('fr-FR', {
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          {/* Détail du bulletin */}
          <table className="w-full mb-6 text-sm">
            <thead>
              <tr className="border-b-2 border-slate-300">
                <th className="text-left py-3 font-bold text-slate-900">
                  Libellés
                </th>
                <th className="text-right py-3 font-bold text-slate-900">
                  Montant (FCFA)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {/* Salaire brut */}
              <tr className="bg-emerald-50">
                <td className="py-3 font-semibold text-slate-900">
                  Salaire de base
                </td>
                <td className="text-right font-semibold text-slate-900">
                  {bulletin.breakdownDetails.baseSalary.toLocaleString('fr-FR')}
                </td>
              </tr>
              {bulletin.breakdownDetails.bonuses > 0 && (
                <tr>
                  <td className="py-3 text-slate-700">Primes & Boni</td>
                  <td className="text-right text-slate-700">
                    {bulletin.breakdownDetails.bonuses.toLocaleString('fr-FR')}
                  </td>
                </tr>
              )}
              {bulletin.breakdownDetails.allowances > 0 && (
                <tr>
                  <td className="py-3 text-slate-700">Allocations</td>
                  <td className="text-right text-slate-700">
                    {bulletin.breakdownDetails.allowances.toLocaleString(
                      'fr-FR'
                    )}
                  </td>
                </tr>
              )}

              {/* Total brut */}
              <tr className="bg-amber-50 font-bold border-y-2 border-slate-300">
                <td className="py-3">Salaire Brut</td>
                <td className="text-right">
                  {bulletin.breakdownDetails.grossSalary.toLocaleString(
                    'fr-FR'
                  )}
                </td>
              </tr>

              {/* Cotisations et prélèvements */}
              <tr>
                <td className="py-3 text-slate-700">Impôt sur le revenu</td>
                <td className="text-right text-red-600">
                  -{bulletin.breakdownDetails.incomeTax.toLocaleString('fr-FR')}
                </td>
              </tr>
              <tr>
                <td className="py-3 text-slate-700">Cotisations sociales</td>
                <td className="text-right text-red-600">
                  -
                  {bulletin.breakdownDetails.socialSecurity.toLocaleString(
                    'fr-FR'
                  )}
                </td>
              </tr>
              <tr>
                <td className="py-3 text-slate-700">Assurance maladie</td>
                <td className="text-right text-red-600">
                  -
                  {bulletin.breakdownDetails.healthInsurance.toLocaleString(
                    'fr-FR'
                  )}
                </td>
              </tr>
              <tr>
                <td className="py-3 text-slate-700">Fonds de retraite</td>
                <td className="text-right text-red-600">
                  -
                  {bulletin.breakdownDetails.retirementFund.toLocaleString(
                    'fr-FR'
                  )}
                </td>
              </tr>

              {/* Total net */}
              <tr className="bg-emerald-100 font-bold border-y-2 border-slate-300">
                <td className="py-3">Salaire Net à Payer</td>
                <td className="text-right text-emerald-700">
                  {bulletin.breakdownDetails.netSalary.toLocaleString('fr-FR')}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Détails additionnels */}
          <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 rounded-lg text-sm">
            <div>
              <p className="text-xs font-bold text-slate-600 uppercase">
                Total Cotisations
              </p>
              <p className="text-lg font-bold text-slate-900">
                {(
                  bulletin.breakdownDetails.socialSecurity +
                  bulletin.breakdownDetails.healthInsurance +
                  bulletin.breakdownDetails.retirementFund
                ).toLocaleString('fr-FR')}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-600 uppercase">
                Impôts & Taxes
              </p>
              <p className="text-lg font-bold text-slate-900">
                {bulletin.breakdownDetails.incomeTax.toLocaleString('fr-FR')}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-600 uppercase">
                Statut: Non Signé
              </p>
              <p className="text-lg font-bold text-amber-600">
                EN ATTENTE SIGNATURE
              </p>
            </div>
          </div>

          {/* Pied de page */}
          <div className="mt-8 pt-6 border-t border-slate-300 text-xs text-slate-600 text-center">
            <p>Generated on {new Date().toLocaleDateString('fr-FR')}</p>
            <p className="mt-2">
              Ceci est un document préalable - Non Signé Numériquement
            </p>
          </div>
        </div>

        {/* Boutons d'actions */}
        <div className="bg-slate-50 border-t border-slate-200 p-6 flex justify-end gap-3">
          <Button variant="outline" className="flex items-center gap-2">
            <Printer size={16} />
            Imprimer
          </Button>
          <Button variant="outline" className="flex items-center gap-2">
            <Download size={16} />
            Télécharger PDF
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700" onClick={onClose}>
            Fermer
          </Button>
        </div>
      </div>
    </div>
  );
};

export default BulletinViewer;
