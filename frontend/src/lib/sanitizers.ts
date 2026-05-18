// Sanitizers utility functions

export const sanitizeString = (input: string): string => {
  return input.trim().replace(/\s+/g, ' ');
};

export const sanitizeNumber = (input: string): number => {
  return parseFloat(input.replace(/[^0-9.-]/g, ''));
};

export const sanitizeEmail = (email: string): string => {
  return email.toLowerCase().trim();
};
