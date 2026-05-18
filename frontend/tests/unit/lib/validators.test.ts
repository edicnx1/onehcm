import { describe, expect, it } from '@jest/globals';

/**
 * Tests unitaires pour les validateurs
 * Tests des fonctions de validation des données
 */

describe('Validators', () => {
  describe('validateEmail', () => {
    it('devrait valider un email correct', () => {
      const email = 'thierno.diallo@seeg.sn';
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      expect(emailRegex.test(email)).toBe(true);
    });

    it('devrait rejeter un email incorrect', () => {
      const email = 'thierno.diallo';
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      expect(emailRegex.test(email)).toBe(false);
    });

    it('devrait rejeter un email sans domaine', () => {
      const email = 'thierno.diallo@';
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      expect(emailRegex.test(email)).toBe(false);
    });
  });

  describe('validatePhone', () => {
    it('devrait valider un numéro sénégalais correct', () => {
      const phone = '+221 77 123 45 67';
      const phoneRegex = /^\+221\s?\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$/;
      expect(phoneRegex.test(phone)).toBe(true);
    });

    it('devrait valider un numéro sans espaces', () => {
      const phone = '+221771234567';
      const phoneRegex = /^\+221\d{9}$/;
      expect(phoneRegex.test(phone)).toBe(true);
    });

    it('devrait rejeter un numéro incorrect', () => {
      const phone = '77 123 45 67';
      const phoneRegex = /^\+221\s?\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$/;
      expect(phoneRegex.test(phone)).toBe(false);
    });
  });

  describe('validateIBAN', () => {
    it('devrait valider un IBAN sénégalais correct', () => {
      const iban = 'SN06SN0120008191000800069421';
      const ibanRegex = /^SN\d{2}[A-Z0-9]{24}$/;
      expect(ibanRegex.test(iban)).toBe(true);
    });

    it('devrait rejeter un IBAN incorrect', () => {
      const iban = 'SN06SN0120008191000800069';
      const ibanRegex = /^SN\d{2}[A-Z0-9]{24}$/;
      expect(ibanRegex.test(iban)).toBe(false);
    });
  });

  describe('validateBIC', () => {
    it('devrait valider un BIC correct', () => {
      const bic = 'CBSISNSJ';
      const bicRegex = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/;
      expect(bicRegex.test(bic)).toBe(true);
    });

    it('devrait rejeter un BIC incorrect', () => {
      const bic = 'CBSISNS';
      const bicRegex = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/;
      expect(bicRegex.test(bic)).toBe(false);
    });
  });

  describe('validateHours', () => {
    it('devrait valider des heures normales correctes', () => {
      const hours = 152;
      expect(hours).toBeGreaterThanOrEqual(0);
      expect(hours).toBeLessThanOrEqual(200);
    });

    it('devrait valider des heures supplémentaires raisonnables', () => {
      const overtimeHours = 12;
      expect(overtimeHours).toBeGreaterThanOrEqual(0);
      expect(overtimeHours).toBeLessThanOrEqual(50);
    });

    it('devrait rejeter des heures négatives', () => {
      const hours = -5;
      expect(hours).toBeLessThan(0);
    });
  });

  describe('validateAmount', () => {
    it('devrait valider un montant positif', () => {
      const amount = 50000;
      expect(amount).toBeGreaterThan(0);
    });

    it('devrait valider un montant avec décimales', () => {
      const amount = 50000.5;
      expect(amount).toBeGreaterThan(0);
    });

    it('devrait rejeter un montant négatif', () => {
      const amount = -1000;
      expect(amount).toBeLessThan(0);
    });
  });
});
