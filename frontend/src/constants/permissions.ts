// Permission constants

export const PERMISSIONS = {
  // DCH
  DCH_EMPLOYEES_READ: 'dch:employees:read',
  DCH_EMPLOYEES_WRITE: 'dch:employees:write',
  DCH_LEAVE_READ: 'dch:leave:read',
  DCH_LEAVE_WRITE: 'dch:leave:write',
  DCH_RECRUITMENT_READ: 'dch:recruitment:read',
  DCH_RECRUITMENT_WRITE: 'dch:recruitment:write',

  // PAIE
  PAIE_CYCLES_READ: 'paie:cycles:read',
  PAIE_CYCLES_WRITE: 'paie:cycles:write',
  PAIE_EVA_READ: 'paie:eva:read',
  PAIE_EVA_WRITE: 'paie:eva:write',
  PAIE_BULLETINS_READ: 'paie:bulletins:read',
  PAIE_SIGNATURES_WRITE: 'paie:signatures:write',

  // Employee
  EMPLOYEE_PROFILE_READ: 'employee:profile:read',
  EMPLOYEE_PROFILE_WRITE: 'employee:profile:write',
  EMPLOYEE_LEAVE_READ: 'employee:leave:read',
  EMPLOYEE_LEAVE_WRITE: 'employee:leave:write',
} as const;
