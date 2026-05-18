import { test, expect } from '@playwright/test';

/**
 * Tests E2E pour le workflow de paie (14 étapes BPMN)
 * Tests du processus complet de paie CNXOne
 */

test.describe('Workflow de paie - 14 étapes BPMN', () => {
  test.beforeEach(async ({ page }) => {
    // Se connecter en tant que gestionnaire de paie
    await page.goto('/login');
    await page.fill('input[name="email"]', 'moussa.fall@seeg.sn');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/admin/paie/dashboard');
  });

  test('Étape 1: Transmission RIA/AE par Chef de secteur', async ({ page }) => {
    await page.goto('/admin/paie/cycles/cycle_2026_03');
    
    // Vérifier que l'étape 1 est affichée
    await expect(page.locator('[data-testid="stage-1"]')).toBeVisible();
    
    // Simuler la transmission des données
    await page.click('[data-testid="transmit-ria-button"]');
    
    // Vérifier que l'étape passe à "completed"
    await expect(page.locator('[data-testid="stage-1-status"]')).toHaveText('completed');
  });

  test('Étape 2: Réception des données par Correspondant RH', async ({ page }) => {
    await page.goto('/admin/paie/cycles/cycle_2026_03');
    
    // Vérifier que l'étape 2 est accessible
    await expect(page.locator('[data-testid="stage-2"]')).toBeVisible();
    
    // Confirmer la réception
    await page.click('[data-testid="confirm-reception-button"]');
    
    // Vérifier le statut
    await expect(page.locator('[data-testid="stage-2-status"]')).toHaveText('completed');
  });

  test('Étape 3: Saisie EVA par Correspondant RH', async ({ page }) => {
    await page.goto('/admin/paie/eva/cycle_2026_03');
    
    // Sélectionner un employé
    await page.click('[data-testid="employee-select"]');
    await page.click('text=Thierno Diallo');
    
    // Saisir les variables
    await page.fill('input[name="regularHours"]', '152');
    await page.fill('input[name="overtimeHours"]', '12');
    await page.fill('input[name="bonusAmount"]', '50000');
    
    // Soumettre
    await page.click('[data-testid="submit-eva-button"]');
    
    // Vérifier la validation
    await expect(page.locator('[data-testid="validation-status"]')).toHaveText('valid');
  });

  test('Étape 4: Vérification de cohérence', async ({ page }) => {
    await page.goto('/admin/paie/eva/cycle_2026_03');
    
    // Lancer la vérification
    await page.click('[data-testid="verify-coherence-button"]');
    
    // Vérifier qu'aucune erreur n'est détectée
    await expect(page.locator('[data-testid="coherence-errors"]')).not.toBeVisible();
    await expect(page.locator('[data-testid="coherence-success"]')).toBeVisible();
  });

  test('Étape 5: Correction EVA', async ({ page }) => {
    await page.goto('/admin/paie/eva/cycle_2026_03');
    
    // Simuler une erreur de validation
    await page.fill('input[name="overtimeHours"]', '50'); // Trop élevé
    
    // Vérifier l'avertissement
    await expect(page.locator('[data-testid="warning-message"]')).toBeVisible();
    
    // Corriger
    await page.fill('input[name="overtimeHours"]', '8');
    await page.click('[data-testid="submit-eva-button"]');
    
    // Vérifier que l'avertissement disparaît
    await expect(page.locator('[data-testid="warning-message"]')).not.toBeVisible();
  });

  test('Étape 6: Exécution du moteur de paie', async ({ page }) => {
    await page.goto('/admin/paie/cycles/cycle_2026_03');
    
    // Lancer le moteur de paie
    await page.click('[data-testid="execute-payroll-button"]');
    
    // Vérifier le statut de progression
    await expect(page.locator('[data-testid="payroll-progress"]')).toBeVisible();
    
    // Attendre la fin
    await page.waitForSelector('[data-testid="payroll-completed"]', { timeout: 10000 });
  });

  test('Étape 7: Vérification des pré-bulletins', async ({ page }) => {
    await page.goto('/admin/paie/bulletins/cycle_2026_03');
    
    // Sélectionner un pré-bulletin
    await page.click('[data-testid="bulletin-emp_001"]');
    
    // Vérifier les montants
    await expect(page.locator('[data-testid="gross-salary"]')).toContainText('650000');
    await expect(page.locator('[data-testid="net-salary"]')).toContainText('521500');
  });

  test('Étape 8: Contrôle Gestionnaire', async ({ page }) => {
    await page.goto('/admin/paie/bulletins/cycle_2026_03');
    
    // Approuver les pré-bulletins
    await page.click('[data-testid="approve-all-button"]');
    
    // Confirmer
    await page.click('[data-testid="confirm-approval-button"]');
    
    // Vérifier le statut
    await expect(page.locator('[data-testid="stage-8-status"]')).toHaveText('completed');
  });

  test('Étape 9: Revue Chef Service', async ({ page }) => {
    await page.goto('/admin/paie/cycles/cycle_2026_03');
    
    // Vérifier le résumé
    await expect(page.locator('[data-testid="payroll-summary"]')).toBeVisible();
    
    // Approuver
    await page.click('[data-testid="chef-approve-button"]');
    
    // Vérifier le statut
    await expect(page.locator('[data-testid="stage-9-status"]')).toHaveText('completed');
  });

  test('Étape 10: Génération des bulletins finaux', async ({ page }) => {
    await page.goto('/admin/paie/bulletins/cycle_2026_03');
    
    // Générer les bulletins finaux
    await page.click('[data-testid="generate-final-button"]');
    
    // Vérifier que les bulletins sont générés
    await expect(page.locator('[data-testid="bulletin-generated"]')).toBeVisible();
  });

  test('Étape 11: Signature électronique', async ({ page }) => {
    await page.goto('/admin/paie/signatures/cycle_2026_03');
    
    // Entrer l'OTP
    await page.fill('input[name="otp"]', '123456');
    
    // Signer
    await page.click('[data-testid="sign-button"]');
    
    // Vérifier la signature
    await expect(page.locator('[data-testid="signature-status"]')).toHaveText('signed');
  });

  test('Étape 12: Transmission bancaire', async ({ page }) => {
    await page.goto('/admin/paie/virements/cycle_2026_03');
    
    // Générer le fichier XML
    await page.click('[data-testid="generate-xml-button"]');
    
    // Vérifier le téléchargement
    const downloadPromise = page.waitForEvent('download');
    await page.click('[data-testid="download-xml-button"]');
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.xml$/);
  });

  test('Étape 13: Suivi des virements', async ({ page }) => {
    await page.goto('/admin/paie/virements/cycle_2026_03');
    
    // Vérifier le statut des virements
    await expect(page.locator('[data-testid="transfer-status"]')).toBeVisible();
    
    // Vérifier que tous les virements sont traités
    await expect(page.locator('[data-testid="all-transfers-processed"]')).toBeVisible();
  });

  test('Étape 14: Archivage et clôture', async ({ page }) => {
    await page.goto('/admin/paie/cycles/cycle_2026_03');
    
    // Clôturer le cycle
    await page.click('[data-testid="close-cycle-button"]');
    
    // Confirmer
    await page.click('[data-testid="confirm-close-button"]');
    
    // Vérifier que le cycle est archivé
    await expect(page.locator('[data-testid="cycle-status"]')).toHaveText('archived');
  });

  test('Workflow complet - Cycle de paie de bout en bout', async ({ page }) => {
    // Test end-to-end du workflow complet
    await page.goto('/admin/paie/cycles/cycle_2026_03');
    
    // Étape 1: Transmission
    await page.click('[data-testid="transmit-ria-button"]');
    await expect(page.locator('[data-testid="stage-1-status"]')).toHaveText('completed');
    
    // Étape 2: Réception
    await page.click('[data-testid="confirm-reception-button"]');
    await expect(page.locator('[data-testid="stage-2-status"]')).toHaveText('completed');
    
    // Étape 3-5: EVA (simulation)
    await page.goto('/admin/paie/eva/cycle_2026_03');
    await page.click('[data-testid="submit-all-eva-button"]');
    
    // Étape 6: Exécution moteur
    await page.goto('/admin/paie/cycles/cycle_2026_03');
    await page.click('[data-testid="execute-payroll-button"]');
    await page.waitForSelector('[data-testid="payroll-completed"]', { timeout: 10000 });
    
    // Étape 7-9: Approbations
    await page.goto('/admin/paie/bulletins/cycle_2026_03');
    await page.click('[data-testid="approve-all-button"]');
    await page.click('[data-testid="chef-approve-button"]');
    
    // Étape 10-11: Bulletins et signature
    await page.click('[data-testid="generate-final-button"]');
    await page.goto('/admin/paie/signatures/cycle_2026_03');
    await page.fill('input[name="otp"]', '123456');
    await page.click('[data-testid="sign-button"]');
    
    // Étape 12-13: Virements
    await page.goto('/admin/paie/virements/cycle_2026_03');
    await page.click('[data-testid="generate-xml-button"]');
    await page.waitForSelector('[data-testid="all-transfers-processed"]', { timeout: 10000 });
    
    // Étape 14: Clôture
    await page.goto('/admin/paie/cycles/cycle_2026_03');
    await page.click('[data-testid="close-cycle-button"]');
    await page.click('[data-testid="confirm-close-button"]');
    
    // Vérification finale
    await expect(page.locator('[data-testid="cycle-status"]')).toHaveText('archived');
    await expect(page.locator('[data-testid="all-stages-completed"]')).toBeVisible();
  });
});
