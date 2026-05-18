// ============================================================================
// Types de Base du Système de Paie SEEG - CNXOne Paie
// ============================================================================

/**
 * Énumération des profils utilisateurs (RBAC)
 */
// UserRole déplacé vers shared/auth/types/auth.types.ts
// Import et réexport pour compatibilité
import { UserRole } from '@/domains/shared/auth/types/auth.types';
export { UserRole };

/**
 * Interface utilisateur du système
 */
export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  sector?: string;
  lastLogin?: Date;
}

/**
 * Les 14 étapes du processus BPMN Lean CNX 4.0
 */
export enum PayrollStage {
  STAGE_1 = 'stage_1', // Transmission RIA/AE
  STAGE_2 = 'stage_2', // Réception données
  STAGE_3 = 'stage_3', // Saisie EVA
  STAGE_4 = 'stage_4', // Vérification cohérence
  STAGE_5 = 'stage_5', // Correction EVA
  STAGE_6 = 'stage_6', // Exécution moteur paie
  STAGE_7 = 'stage_7', // Vérification pré-bulletins
  STAGE_8 = 'stage_8', // Contrôle Gestionnaire
  STAGE_9 = 'stage_9', // Revue Chef Service
  STAGE_10 = 'stage_10', // Générations bulletins finaux
  STAGE_11 = 'stage_11', // Signature électronique
  STAGE_12 = 'stage_12', // Transmission bancaire
  STAGE_13 = 'stage_13', // Suivi virements
  STAGE_14 = 'stage_14', // Archivage & Clôture
}

/**
 * État global du processus de paie
 */
export type PayrollStageStatus =
  | 'pending'
  | 'in-progress'
  | 'completed'
  | 'rejected'
  | 'blocked';

/**
 * Cycle de paie
 */
export interface PayrollCycle {
  id: string;
  month: number;
  year: number;
  cycleKey: string; // Format: "2026-03"
  status: 'draft' | 'processing' | 'completed' | 'archived';
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  stageStatuses: Record<PayrollStage, PayrollStageStatus>;
  rejectionReasons?: Partial<Record<PayrollStage, string>>;
}

/**
 * Données variables d'un employé par cycle
 */
export interface EmployeeVariables {
  id: string;
  employeeId: string;
  cycleId: string;
  // Variables de travail
  regularHours: number;
  overtimeHours: number;
  bonusAmount: number;
  deductionAmount: number;
  // Absences
  sickLeaveDays: number;
  unpaidLeaveDays: number;
  paidLeaveDays: number;
  // Cotisations
  additionalContribution?: number;
  // Métadonnées
  submittedBy: string;
  submittedAt?: Date;
  lastModifiedBy: string;
  lastModifiedAt: Date;
  validationStatus: 'valid' | 'invalid' | 'warning' | 'pending';
  validationErrors?: ValidationError[];
}

/**
 * Erreur de validation en temps réel
 */
export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
  suggestedValue?: number;
}

/**
 * Pré-bulletin (avant signature électronique)
 */
export interface PreBulletin {
  id: string;
  employeeId: string;
  cycleId: string;
  grossSalary: number;
  netSalary: number;
  taxableIncome: number;
  incomeTax: number;
  socialContributions: number;
  deductions: number;
  allowances: number;
  breakdownDetails: BulletinBreakdown;
  generatedAt: Date;
  validatedBy?: string;
  validatedAt?: Date;
  rejectionReason?: string;
}

/**
 * Détails du bulletin (ventilation)
 */
export interface BulletinBreakdown {
  baseSalary: number;
  bonuses: number;
  allowances: number;
  grossSalary: number;
  incomeTax: number;
  socialSecurity: number;
  healthInsurance: number;
  retirementFund: number;
  totalDeductions: number;
  netSalary: number;
}

/**
 * Bulletin final signé
 */
export interface SignedBulletin extends PreBulletin {
  signatureHash: string;
  signedBy: string;
  signedAt: Date;
  signingOTP?: string;
  auditTrail: AuditEntry[];
}

/**
 * Entrée d'audit pour traçabilité
 */
export interface AuditEntry {
  timestamp: Date;
  action: string;
  actor: string;
  details?: Record<string, unknown>;
}

/**
 * Informations bancaires pour virements
 */
export interface BankingInfo {
  id: string;
  employeeId: string;
  iban: string;
  bic?: string;
  bankName: string;
  accountHolder: string;
  isDefault: boolean;
}

/**
 * Transfert de paie (fichier XML bancaire)
 */
export interface PayrollTransfer {
  id: string;
  cycleId: string;
  transferDate: Date;
  totalAmount: number;
  currency: string;
  status: 'pending' | 'initiated' | 'processed' | 'confirmed' | 'failed';
  referenceNumber?: string;
  transferFile?: {
    filename: string;
    format: 'xml' | 'csv';
    content: string;
  };
  employeeTransfers: EmployeeTransfer[];
  createdBy: string;
  createdAt: Date;
  processedAt?: Date;
}

/**
 * Transfert unitaire pour un employé
 */
export interface EmployeeTransfer {
  id: string;
  transferId: string;
  employeeId: string;
  bulletinId: string;
  amount: number;
  bankingInfo: BankingInfo;
  status: 'pending' | 'processed' | 'failed';
  statusMessage?: string;
  executedAt?: Date;
}

/**
 * État collectif par secteur
 */
export interface SectorPayrollStatus {
  sectorId: string;
  sectorName: string;
  cycleId: string;
  employeeCount: number;
  completedCount: number;
  pendingCount: number;
  rejectedCount: number;
  completionPercentage: number;
  estimatedCompletion?: Date;
  lastUpdate: Date;
}

/**
 * Données de notification/feedback
 */
export interface PayrollNotification {
  id: string;
  userId: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  action?: {
    label: string;
    link: string;
  };
  read: boolean;
  createdAt: Date;
}
