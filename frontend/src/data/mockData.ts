import {
  BankingInfo,
  EmployeeVariables,
  PayrollCycle,
  PayrollStage,
  PreBulletin,
  SectorPayrollStatus,
  User,
} from '@/domains/paie/cycles/types/payroll';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import { Employee } from '@/domains/shared/employees/types/employee';

/**
 * Données mock d'utilisateurs par profil
 */
export const mockUsers: Partial<Record<UserRole, User>> = {
  [UserRole.ADMIN_SIRH]: {
    id: 'user_0',
    name: 'Administrateur Système',
    email: 'admin@seeg.sn',
    role: UserRole.ADMIN_SIRH,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin',
    lastLogin: new Date(),
  },
  [UserRole.CHEF_SECTEUR]: {
    id: 'user_1',
    name: 'Marc Diallo',
    email: 'marc.diallo@seeg.sn',
    role: UserRole.CHEF_SECTEUR,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marc',
    sector: 'Électricité Ouest',
    lastLogin: new Date(),
  },
  [UserRole.CORRESPONDANT_RH]: {
    id: 'user_2',
    name: 'Aïssatou Sy',
    email: 'aissatou.sy@seeg.sn',
    role: UserRole.CORRESPONDANT_RH,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aissatou',
    sector: 'RH - Dakar',
    lastLogin: new Date(),
  },
  [UserRole.GESTIONNAIRE_PAIE]: {
    id: 'user_3',
    name: 'Moussa Fall',
    email: 'moussa.fall@seeg.sn',
    role: UserRole.GESTIONNAIRE_PAIE,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Moussa',
    lastLogin: new Date(),
  },
  [UserRole.CHEF_SERVICE_PAIE]: {
    id: 'user_4',
    name: 'Dr. Amadou BA',
    email: 'amadou.ba@seeg.sn',
    role: UserRole.CHEF_SERVICE_PAIE,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Amadou',
    lastLogin: new Date(),
  },
  [UserRole.DFC]: {
    id: 'user_5',
    name: 'Directeur Finance Comptabilité',
    email: 'dfc@seeg.sn',
    role: UserRole.DFC,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=DFC',
    lastLogin: new Date(),
  },
  [UserRole.EMPLOYE]: {
    id: 'user_7',
    name: 'Employé SEEG',
    email: 'employe@seeg.sn',
    role: UserRole.EMPLOYE,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Employe',
    lastLogin: new Date(),
  },
  [UserRole.DSI]: {
    id: 'user_8',
    name: 'Directeur SI',
    email: 'dsi@seeg.sn',
    role: UserRole.DSI,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=DSI',
    lastLogin: new Date(),
  },
};

/**
 * Employés pour test
 */
export const mockEmployees: Employee[] = [
  {
    id: 'emp_001',
    firstName: 'Thierno',
    lastName: 'Diallo',
    email: 'thierno.diallo@seeg.sn',
    phone: '+221 77 123 45 67',
    department: 'Électricité Ouest',
    position: 'Ingénieur Électrique',
    hireDate: '2018-06-15',
    status: 'active',
  },
  {
    id: 'emp_002',
    firstName: 'Fatoumata',
    lastName: 'Sène',
    email: 'fatoumata.sene@seeg.sn',
    phone: '+221 78 234 56 78',
    department: 'RH',
    position: 'Responsable Paie',
    hireDate: '2019-03-20',
    status: 'active',
  },
  {
    id: 'emp_003',
    firstName: 'Cheikh',
    lastName: 'Sarr',
    email: 'cheikh.sarr@seeg.sn',
    phone: '+221 76 345 67 89',
    department: 'Électricité Est',
    position: 'Technicien Maintenance',
    hireDate: '2020-01-10',
    status: 'active',
  },
  {
    id: 'emp_004',
    firstName: 'Mame',
    lastName: 'Barry',
    email: 'mame.barry@seeg.sn',
    phone: '+221 75 456 78 90',
    department: 'Finance',
    position: 'Comptable',
    hireDate: '2017-05-12',
    status: 'active',
  },
  {
    id: 'emp_005',
    firstName: 'Awa',
    lastName: 'Gaye',
    email: 'awa.gaye@seeg.sn',
    phone: '+221 77 567 89 01',
    department: 'Électricité Ouest',
    position: 'Agent de Service',
    hireDate: '2021-08-01',
    status: 'active',
  },
];

/**
 * Cycle de paie courant (Mars 2026)
 */
export const mockCurrentCycle: PayrollCycle = {
  id: 'cycle_2026_03',
  month: 3,
  year: 2026,
  cycleKey: '2026-03',
  status: 'processing',
  startDate: new Date('2026-03-01'),
  endDate: new Date('2026-03-31'),
  createdAt: new Date('2026-02-25'),
  updatedAt: new Date('2026-03-15'),
  createdBy: 'user_2',
  stageStatuses: {
    [PayrollStage.STAGE_1]: 'completed',
    [PayrollStage.STAGE_2]: 'completed',
    [PayrollStage.STAGE_3]: 'in-progress',
    [PayrollStage.STAGE_4]: 'in-progress',
    [PayrollStage.STAGE_5]: 'pending',
    [PayrollStage.STAGE_6]: 'pending',
    [PayrollStage.STAGE_7]: 'pending',
    [PayrollStage.STAGE_8]: 'pending',
    [PayrollStage.STAGE_9]: 'pending',
    [PayrollStage.STAGE_10]: 'pending',
    [PayrollStage.STAGE_11]: 'pending',
    [PayrollStage.STAGE_12]: 'pending',
    [PayrollStage.STAGE_13]: 'pending',
    [PayrollStage.STAGE_14]: 'pending',
  },
};

/**
 * Variables des employés pour le cycle courant
 */
export const mockEmployeeVariables: EmployeeVariables[] = [
  {
    id: 'var_001',
    employeeId: 'emp_001',
    cycleId: 'cycle_2026_03',
    regularHours: 152,
    overtimeHours: 12,
    bonusAmount: 50000,
    deductionAmount: 0,
    sickLeaveDays: 0,
    unpaidLeaveDays: 0,
    paidLeaveDays: 2,
    submittedBy: 'user_2',
    lastModifiedBy: 'user_2',
    lastModifiedAt: new Date('2026-03-10'),
    validationStatus: 'valid',
  },
  {
    id: 'var_002',
    employeeId: 'emp_002',
    cycleId: 'cycle_2026_03',
    regularHours: 160,
    overtimeHours: 4,
    bonusAmount: 30000,
    deductionAmount: 5000,
    sickLeaveDays: 1,
    unpaidLeaveDays: 0,
    paidLeaveDays: 0,
    submittedBy: 'user_2',
    lastModifiedBy: 'user_2',
    lastModifiedAt: new Date('2026-03-12'),
    validationStatus: 'valid',
  },
  {
    id: 'var_003',
    employeeId: 'emp_003',
    cycleId: 'cycle_2026_03',
    regularHours: 160,
    overtimeHours: 8,
    bonusAmount: 0,
    deductionAmount: 0,
    sickLeaveDays: 0,
    unpaidLeaveDays: 0,
    paidLeaveDays: 1,
    submittedBy: 'user_2',
    lastModifiedBy: 'user_2',
    lastModifiedAt: new Date('2026-03-14'),
    validationStatus: 'warning',
    validationErrors: [
      {
        field: 'overtimeHours',
        message: 'Dépassement des heures supplémentaires recommandé',
        severity: 'warning',
        suggestedValue: 5,
      },
    ],
  },
];

/**
 * Pré-bulletins générés
 */
export const mockPreBulletins: PreBulletin[] = [
  {
    id: 'prebulletin_001',
    employeeId: 'emp_001',
    cycleId: 'cycle_2026_03',
    grossSalary: 650000,
    netSalary: 521500,
    taxableIncome: 650000,
    incomeTax: 97500,
    socialContributions: 31000,
    deductions: 0,
    allowances: 50000,
    breakdownDetails: {
      baseSalary: 600000,
      bonuses: 50000,
      allowances: 0,
      grossSalary: 650000,
      incomeTax: 97500,
      socialSecurity: 20800,
      healthInsurance: 6500,
      retirementFund: 3700,
      totalDeductions: 128500,
      netSalary: 521500,
    },
    generatedAt: new Date('2026-03-14'),
  },
  {
    id: 'prebulletin_002',
    employeeId: 'emp_002',
    cycleId: 'cycle_2026_03',
    grossSalary: 520000,
    netSalary: 416000,
    taxableIncome: 520000,
    incomeTax: 78000,
    socialContributions: 26000,
    deductions: 5000,
    allowances: 30000,
    breakdownDetails: {
      baseSalary: 490000,
      bonuses: 30000,
      allowances: 0,
      grossSalary: 520000,
      incomeTax: 78000,
      socialSecurity: 16640,
      healthInsurance: 5200,
      retirementFund: 4160,
      totalDeductions: 104000,
      netSalary: 416000,
    },
    generatedAt: new Date('2026-03-14'),
  },
];

/**
 * Informations bancaires
 */
export const mockBankingInfo: BankingInfo[] = [
  {
    id: 'bank_001',
    employeeId: 'emp_001',
    iban: 'SN06SN0120008191000800069421',
    bic: 'CBSISNSJ',
    bankName: 'Crédit du Gabon',
    accountHolder: 'Thierno Diallo',
    isDefault: true,
  },
  {
    id: 'bank_002',
    employeeId: 'emp_002',
    iban: 'SN06SN0100012345678900123456',
    bic: 'BADMSNDJ',
    bankName: 'Bank of Africa',
    accountHolder: 'Fatoumata Sène',
    isDefault: true,
  },
];

/**
 * État d'avancement par secteur
 */
export const mockSectorStatus: SectorPayrollStatus[] = [
  {
    sectorId: 'sector_1',
    sectorName: 'Électricité Ouest',
    cycleId: 'cycle_2026_03',
    employeeCount: 45,
    completedCount: 38,
    pendingCount: 5,
    rejectedCount: 2,
    completionPercentage: 84.4,
    lastUpdate: new Date('2026-03-15 14:30:00'),
  },
  {
    sectorId: 'sector_2',
    sectorName: 'Électricité Est',
    cycleId: 'cycle_2026_03',
    employeeCount: 32,
    completedCount: 28,
    pendingCount: 4,
    rejectedCount: 0,
    completionPercentage: 87.5,
    lastUpdate: new Date('2026-03-15 14:25:00'),
  },
  {
    sectorId: 'sector_3',
    sectorName: 'RH - Dakar',
    cycleId: 'cycle_2026_03',
    employeeCount: 12,
    completedCount: 12,
    pendingCount: 0,
    rejectedCount: 0,
    completionPercentage: 100,
    lastUpdate: new Date('2026-03-15 14:20:00'),
  },
];

/**
 * Configuration des rôles et leurs permissions
 */
export const rolePermissions: Partial<Record<UserRole, string[]>> = {
  [UserRole.ADMIN_SIRH]: [
    'view_all',
    'manage_users',
    'manage_cycles',
    'approve_all',
    'configure_system',
  ],
  [UserRole.CHEF_SECTEUR]: [
    'view_own_sector',
    'submit_employee_data',
    'view_status',
  ],
  [UserRole.CORRESPONDANT_RH]: [
    'view_all_employees',
    'enter_eva_data',
    'validate_consistency',
    'manage_leave_data',
  ],
  [UserRole.GESTIONNAIRE_PAIE]: [
    'execute_payroll_engine',
    'verify_payroll',
    'review_bulletins',
    'handle_rejections',
  ],
  [UserRole.CHEF_SERVICE_PAIE]: [
    'approve_payroll',
    'sign_payroll',
    'handle_rejections',
    'view_all_data',
  ],
  [UserRole.DFC]: [
    'generate_bank_file',
    'track_transfers',
    'export_to_accounting',
    'generate_reports',
  ],
  [UserRole.DSI]: ['view_all', 'manage_users', 'configure_system', 'view_system_logs', 'manage_systems'],
  [UserRole.EMPLOYE]: ['view_own_bulletin', 'download_bulletin_pdf', 'view_own_profile'],
};

/**
 * Descriptions des 14 étapes
 */
export const payrollStageDescriptions: Record<
  PayrollStage,
  {
    title: string;
    description: string;
    responsibleRole: UserRole;
  }
> = {
  [PayrollStage.STAGE_1]: {
    title: 'Transmission RIA/AE',
    description: 'Chefs de secteur transmettent les données',
    responsibleRole: UserRole.CHEF_SECTEUR,
  },
  [PayrollStage.STAGE_2]: {
    title: 'Réception données',
    description: 'Vérification et enregistrement',
    responsibleRole: UserRole.CORRESPONDANT_RH,
  },
  [PayrollStage.STAGE_3]: {
    title: 'Saisie EVA',
    description: "Saisie des éléments variables d'appréciation",
    responsibleRole: UserRole.CORRESPONDANT_RH,
  },
  [PayrollStage.STAGE_4]: {
    title: 'Vérification cohérence',
    description: "Contrôle d'intégrité des données",
    responsibleRole: UserRole.CORRESPONDANT_RH,
  },
  [PayrollStage.STAGE_5]: {
    title: 'Correction EVA',
    description: 'Correction des anomalies détectées',
    responsibleRole: UserRole.CORRESPONDANT_RH,
  },
  [PayrollStage.STAGE_6]: {
    title: 'Exécution moteur paie',
    description: 'Calcul des salaires et cotisations',
    responsibleRole: UserRole.GESTIONNAIRE_PAIE,
  },
  [PayrollStage.STAGE_7]: {
    title: 'Vérification pré-bulletins',
    description: 'Contrôle des résultats du moteur',
    responsibleRole: UserRole.GESTIONNAIRE_PAIE,
  },
  [PayrollStage.STAGE_8]: {
    title: 'Contrôle Gestionnaire',
    description: 'Approbation technique',
    responsibleRole: UserRole.GESTIONNAIRE_PAIE,
  },
  [PayrollStage.STAGE_9]: {
    title: 'Revue Chef Service',
    description: 'Approbation hiérarchique',
    responsibleRole: UserRole.CHEF_SERVICE_PAIE,
  },
  [PayrollStage.STAGE_10]: {
    title: 'Générations bulletins finaux',
    description: 'Finalisation des bulletins de paie',
    responsibleRole: UserRole.CHEF_SERVICE_PAIE,
  },
  [PayrollStage.STAGE_11]: {
    title: 'Signature électronique',
    description: 'Signature électronique sécurisée (OTP)',
    responsibleRole: UserRole.CHEF_SERVICE_PAIE,
  },
  [PayrollStage.STAGE_12]: {
    title: 'Transmission bancaire',
    description: 'Envoi fichier XML aux banques',
    responsibleRole: UserRole.DFC,
  },
  [PayrollStage.STAGE_13]: {
    title: 'Suivi virements',
    description: 'Suivi du traitement des virements',
    responsibleRole: UserRole.DFC,
  },
  [PayrollStage.STAGE_14]: {
    title: 'Archivage & Clôture',
    description: 'Archivage et clôture du cycle',
    responsibleRole: UserRole.CHEF_SERVICE_PAIE,
  },
};
/**
 * Données de présences (Employé)
 */
export const mockAttendance = {
  month: 'Novembre',
  year: 2025,
  summary: {
    workedHours: 142,
    theoreticalHours: 160,
    overtimeHours: 12,
    attendancePercentage: 88,
    hasAssiduity: false,
    status: 'Validé',
  },
  days: [
    { day: 10, month: 'Novembre', year: 2025, type: 'regular', impact: 'Aujourd\'hui' },
    { day: 15, month: 'Novembre', year: 2025, type: 'anomalie', impact: '-12 500 FCFA' },
    { day: 20, month: 'Novembre', year: 2025, type: 'supp', workedHours: '8h45', impact: '+4 500 FCFA' },
  ],
};

/**
 * Données de congés (Employé)
 */
export const mockLeaves = {
  balances: [
    {
      type: 'Congé Annuel',
      total: 24,
      available: 12,
      used: 12,
      nextLeaveDate: '15-20 décembre 2025',
      impactPaie: 'Aucun',
    },
    { type: 'Congé Maladie', total: 12, available: 6, used: 6, impactPaie: 'Appliqué' },
    { type: 'Congé Maternité', total: 90, available: 90, used: 0, impactPaie: 'Aucun' },
  ],
  requests: [
    { id: '2025-045', type: 'Maladie', status: 'approved', duration: 6, startDate: '2025-10-01', endDate: '2025-10-06', impactPaie: 'Appliqué' },
    { id: '2025-046', type: 'Maternité', status: 'pending', duration: 90, startDate: '2026-01-01', endDate: '2026-03-31', impactPaie: 'Aucun' },
  ],
};

/**
 * Données de bulletins (Employé)
 */
export const mockBulletins = [
  { id: '1', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '2', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '3', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '4', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '5', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '6', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '7', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '8', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '9', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '10', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '11', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '12', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
  { id: '13', numero: '485328', dateEdition: '23/04/2026', period: 'Avril 2026' },
];

/**
 * Données de demandes (Employé)
 */
export const mockRequests = [
  {
    id: '1',
    type: 'Demande congé annuel',
    period: 'Du 15/03/2026 au 22/03/2026',
    status: 'pending',
    statusLabel: 'En attente',
    dateRequest: '01/03/2026',
    motif: 'Congés annuels',
  },
];
