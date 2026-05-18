// API endpoint constants

export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  REFRESH: '/auth/refresh',

  // Employees
  EMPLOYEES: '/employees',
  EMPLOYEE_BY_ID: (id: string) => `/employees/${id}`,

  // Payroll
  PAYROLL_CYCLES: '/payroll/cycles',
  PAYROLL_CYCLE_BY_ID: (id: string) => `/payroll/cycles/${id}`,
  PAYROLL_EVA: '/payroll/eva',
  PAYROLL_BULLETINS: '/payroll/bulletins',

  // Leave
  LEAVE_REQUESTS: '/leave/requests',
  LEAVE_REQUEST_BY_ID: (id: string) => `/leave/requests/${id}`,
} as const;
