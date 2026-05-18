// PAIE domain configuration

export const PAIE_CONFIG = {
  cycles: {
    monthly: true,
    processingDay: 25,
    paymentDay: 30,
  },

  eva: {
    deadlineDays: 5,
    maxAdjustmentsPerCycle: 100,
  },

  bulletins: {
    retentionPeriod: 5, // years
    archiveFormat: 'pdf',
  },

  workflow: {
    stages: 14,
    requiredApprovers: 2,
  },

  signatures: {
    otpExpiry: 300, // seconds
    maxAttempts: 3,
  },

  transfers: {
    bankValidation: true,
    batchProcessing: true,
  },
} as const;
