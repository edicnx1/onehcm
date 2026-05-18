// RBAC (Role-Based Access Control) constants

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN_DCH: 'admin_dch',
  ADMIN_PAIE: 'admin_paie',
  EMPLOYEE: 'employee',
} as const;

export const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: ['*'], // All permissions

  [ROLES.ADMIN_DCH]: ['dch:*', 'employee:profile:read', 'employee:leave:read'],

  [ROLES.ADMIN_PAIE]: [
    'paie:*',
    'employee:profile:read',
    'employee:bulletins:read',
  ],

  [ROLES.EMPLOYEE]: ['employee:*'],
} as const;
