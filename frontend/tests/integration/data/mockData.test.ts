import { describe, it, expect } from '@jest/globals';
import {
  mockUsers,
  mockEmployees,
  mockCurrentCycle,
  mockEmployeeVariables,
  mockPreBulletins,
  mockBankingInfo,
  mockSectorStatus,
  rolePermissions,
  payrollStageDescriptions,
} from '@/data/mockData';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import { PayrollStage } from '@/domains/paie/cycles/types/payroll';

/**
 * Tests d'intégration pour les données mockées
 * Vérifie la cohérence des données et les relations entre elles
 */
describe('Mock Data Integration', () => {
  describe('mockUsers', () => {
    it('devrait contenir tous les rôles utilisateur définis', () => {
      const expectedRoles = [
        UserRole.ADMIN,
        UserRole.CHEF_SECTEUR,
        UserRole.CORRESPONDANT_RH,
        UserRole.GESTIONNAIRE_PAIE,
        UserRole.CHEF_SERVICE_PAIE,
        UserRole.DFC,
        UserRole.COLLABORATEUR,
      ];

      expectedRoles.forEach((role) => {
        expect(mockUsers[role]).toBeDefined();
        expect(mockUsers[role].role).toBe(role);
      });
    });

    it('devrait avoir des emails valides pour tous les utilisateurs', () => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      Object.values(mockUsers).forEach((user) => {
        expect(emailRegex.test(user.email)).toBe(true);
      });
    });
  });

  describe('mockEmployees', () => {
    it('devrait avoir des employés avec des données valides', () => {
      expect(mockEmployees.length).toBeGreaterThan(0);

      mockEmployees.forEach((employee) => {
        expect(employee.id).toBeDefined();
        expect(employee.firstName).toBeDefined();
        expect(employee.lastName).toBeDefined();
        expect(employee.email).toBeDefined();
        expect(employee.department).toBeDefined();
        expect(employee.position).toBeDefined();
        expect(employee.status).toBe('active');
      });
    });

    it('devrait avoir des emails uniques', () => {
      const emails = mockEmployees.map((e) => e.email);
      const uniqueEmails = new Set(emails);
      expect(uniqueEmails.size).toBe(emails.length);
    });
  });

  describe('mockCurrentCycle', () => {
    it('devrait avoir un cycle de paie valide', () => {
      expect(mockCurrentCycle.id).toBeDefined();
      expect(mockCurrentCycle.month).toBeGreaterThan(0);
      expect(mockCurrentCycle.month).toBeLessThanOrEqual(12);
      expect(mockCurrentCycle.year).toBeGreaterThan(2020);
      expect(mockCurrentCycle.cycleKey).toMatch(/^\d{4}-\d{2}$/);
      expect(['draft', 'processing', 'completed', 'archived']).toContain(
        mockCurrentCycle.status
      );
    });

    it('devrait avoir des statuts pour toutes les 14 étapes', () => {
      const stages = Object.values(PayrollStage);
      stages.forEach((stage) => {
        expect(mockCurrentCycle.stageStatuses[stage]).toBeDefined();
        expect(['pending', 'in-progress', 'completed', 'rejected', 'blocked']).toContain(
          mockCurrentCycle.stageStatuses[stage]
        );
      });
    });
  });

  describe('mockEmployeeVariables', () => {
    it('devrait avoir des variables d\'employé valides', () => {
      expect(mockEmployeeVariables.length).toBeGreaterThan(0);

      mockEmployeeVariables.forEach((variables) => {
        expect(variables.id).toBeDefined();
        expect(variables.employeeId).toBeDefined();
        expect(variables.cycleId).toBe(mockCurrentCycle.id);
        expect(variables.regularHours).toBeGreaterThanOrEqual(0);
        expect(variables.overtimeHours).toBeGreaterThanOrEqual(0);
        expect(variables.bonusAmount).toBeGreaterThanOrEqual(0);
        expect(variables.deductionAmount).toBeGreaterThanOrEqual(0);
      });
    });

    it('devrait avoir des IDs d\'employé correspondant aux employés mockés', () => {
      const employeeIds = mockEmployees.map((e) => e.id);
      mockEmployeeVariables.forEach((variables) => {
        expect(employeeIds).toContain(variables.employeeId);
      });
    });
  });

  describe('mockPreBulletins', () => {
    it('devrait avoir des pré-bulletins valides', () => {
      expect(mockPreBulletins.length).toBeGreaterThan(0);

      mockPreBulletins.forEach((bulletin) => {
        expect(bulletin.id).toBeDefined();
        expect(bulletin.employeeId).toBeDefined();
        expect(bulletin.cycleId).toBe(mockCurrentCycle.id);
        expect(bulletin.grossSalary).toBeGreaterThan(0);
        expect(bulletin.netSalary).toBeGreaterThan(0);
        expect(bulletin.netSalary).toBeLessThan(bulletin.grossSalary);
      });
    });

    it('devrait avoir des détails de ventilation cohérents', () => {
      mockPreBulletins.forEach((bulletin) => {
        const { breakdownDetails } = bulletin;
        expect(breakdownDetails.baseSalary).toBeGreaterThan(0);
        expect(breakdownDetails.grossSalary).toBe(bulletin.grossSalary);
        expect(breakdownDetails.netSalary).toBe(bulletin.netSalary);
        expect(breakdownDetails.totalDeductions).toBe(
          breakdownDetails.incomeTax +
            breakdownDetails.socialSecurity +
            breakdownDetails.healthInsurance +
            breakdownDetails.retirementFund
        );
      });
    });
  });

  describe('mockBankingInfo', () => {
    it('devrait avoir des informations bancaires valides', () => {
      expect(mockBankingInfo.length).toBeGreaterThan(0);

      mockBankingInfo.forEach((banking) => {
        expect(banking.id).toBeDefined();
        expect(banking.employeeId).toBeDefined();
        expect(banking.iban).toBeDefined();
        expect(banking.iban).toMatch(/^SN\d{2}[A-Z0-9]{24}$/);
        expect(banking.bankName).toBeDefined();
        expect(banking.accountHolder).toBeDefined();
      });
    });

    it('devrait avoir un compte par défaut par employé', () => {
      const employeeIds = mockBankingInfo.map((b) => b.employeeId);
      const uniqueEmployeeIds = new Set(employeeIds);
      const defaultAccounts = mockBankingInfo.filter((b) => b.isDefault);
      expect(defaultAccounts.length).toBe(uniqueEmployeeIds.size);
    });
  });

  describe('mockSectorStatus', () => {
    it('devrait avoir des statuts de secteur valides', () => {
      expect(mockSectorStatus.length).toBeGreaterThan(0);

      mockSectorStatus.forEach((status) => {
        expect(status.sectorId).toBeDefined();
        expect(status.sectorName).toBeDefined();
        expect(status.cycleId).toBe(mockCurrentCycle.id);
        expect(status.employeeCount).toBeGreaterThan(0);
        expect(status.completedCount).toBeLessThanOrEqual(status.employeeCount);
        expect(status.pendingCount).toBeGreaterThanOrEqual(0);
        expect(status.rejectedCount).toBeGreaterThanOrEqual(0);
        expect(status.completionPercentage).toBeGreaterThanOrEqual(0);
        expect(status.completionPercentage).toBeLessThanOrEqual(100);
      });
    });

    it('devrait avoir des pourcentages de completion cohérents', () => {
      mockSectorStatus.forEach((status) => {
        const expectedPercentage =
          (status.completedCount / status.employeeCount) * 100;
        expect(Math.abs(status.completionPercentage - expectedPercentage)).toBeLessThan(
          0.1
        );
      });
    });
  });

  describe('rolePermissions', () => {
    it('devrait avoir des permissions pour tous les rôles', () => {
      Object.values(UserRole).forEach((role) => {
        expect(rolePermissions[role]).toBeDefined();
        expect(Array.isArray(rolePermissions[role])).toBe(true);
      });
    });

    it('devrait avoir des permissions uniques par rôle', () => {
      const adminPermissions = rolePermissions[UserRole.ADMIN];
      const collaborateurPermissions = rolePermissions[UserRole.COLLABORATEUR];
      expect(adminPermissions.length).toBeGreaterThan(collaborateurPermissions.length);
    });
  });

  describe('payrollStageDescriptions', () => {
    it('devrait avoir des descriptions pour toutes les 14 étapes', () => {
      const stages = Object.values(PayrollStage);
      stages.forEach((stage) => {
        expect(payrollStageDescriptions[stage]).toBeDefined();
        expect(payrollStageDescriptions[stage].title).toBeDefined();
        expect(payrollStageDescriptions[stage].description).toBeDefined();
        expect(payrollStageDescriptions[stage].responsibleRole).toBeDefined();
      });
    });

    it('devrait avoir des rôles responsables valides', () => {
      Object.values(payrollStageDescriptions).forEach((stage) => {
        expect(Object.values(UserRole)).toContain(stage.responsibleRole);
      });
    });
  });
});
