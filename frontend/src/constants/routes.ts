// Route constants

export const ROUTES = {
  // Auth
  LOGIN: '/login',
  FORGOT_PASSWORD: '/mot-de-passe-oublie',

  // Admin
  ADMIN_DASHBOARD: '/admin/dashboard',

  // DCH
  DCH_EMPLOYEES: '/admin/dch/employes',
  DCH_LEAVE: '/admin/dch/congés',
  DCH_RECRUITMENT: '/admin/dch/recrutement',
  DCH_TRAINING: '/admin/dch/formations',
  DCH_PERFORMANCE: '/admin/dch/évaluations',
  DCH_ADMIN: '/admin/dch/administration',

  // PAIE
  PAIE_CYCLES: '/admin/paie/cycles',
  PAIE_EVA: '/admin/paie/eva',
  PAIE_BULLETINS: '/admin/paie/bulletins',
  PAIE_WORKFLOW: '/admin/paie/workflow',
  PAIE_SIGNATURES: '/admin/paie/signatures',
  PAIE_TRANSFERS: '/admin/paie/virements',
  PAIE_ADMIN: '/admin/paie/administration',

  // Employee
  EMPLOYEE_DASHBOARD: '/employee/dashboard',
  EMPLOYEE_PROFILE: '/employee/profil',
  EMPLOYEE_LEAVE: '/employee/mes-congés',
  EMPLOYEE_BULLETINS: '/employee/mes-bulletins',
  EMPLOYEE_TRAINING: '/employee/mes-formations',
  EMPLOYEE_PERFORMANCE: '/employee/mes-évaluations',
  EMPLOYEE_DOCUMENTS: '/employee/documents',
} as const;
