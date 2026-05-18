// DCH domain configuration

export const DCH_CONFIG = {
  leave: {
    maxDaysPerYear: 30,
    minDaysBetweenRequests: 7,
    approvalWorkflow: ['manager', 'hr'],
  },

  recruitment: {
    maxCandidatesPerPosition: 50,
    interviewStages: ['screening', 'technical', 'hr'],
  },

  training: {
    maxEmployeesPerSession: 20,
    minNoticeDays: 14,
  },

  performance: {
    reviewCycle: 'annual',
    ratingScale: [1, 2, 3, 4, 5],
  },
} as const;
