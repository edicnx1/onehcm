// Employee domain configuration

export const EMPLOYEE_CONFIG = {
  profile: {
    requiredFields: ['firstName', 'lastName', 'email', 'phone'],
    optionalFields: ['address', 'emergencyContact'],
  },

  leave: {
    maxPendingRequests: 3,
    cancellationNoticeDays: 2,
  },

  bulletins: {
    accessPeriod: 3, // years
    downloadLimit: 10,
  },

  training: {
    maxEnrollments: 5,
    cancellationNoticeDays: 7,
  },

  performance: {
    selfReviewRequired: true,
    managerReviewRequired: true,
  },
} as const;
