import { test, expect } from '@playwright/test';

/**
 * Tests E2E pour l'authentification
 * Tests du workflow de connexion
 */

test.describe('Workflow de connexion', () => {
  test('devrait permettre à un utilisateur de se connecter avec des identifiants valides', async ({
    page,
  }) => {
    await page.goto('/login');

    // Remplir le formulaire de connexion
    await page.fill('input[name="email"]', 'admin@seeg.sn');
    await page.fill('input[name="password"]', 'password123');

    // Cliquer sur le bouton de connexion
    await page.click('button[type="submit"]');

    // Vérifier la redirection vers le dashboard
    await expect(page).toHaveURL('/admin/dashboard');

    // Vérifier que l'utilisateur est connecté
    await expect(page.locator('[data-testid="user-avatar"]')).toBeVisible();
  });

  test('devrait afficher une erreur avec des identifiants invalides', async ({
    page,
  }) => {
    await page.goto('/login');

    // Remplir le formulaire avec des identifiants invalides
    await page.fill('input[name="email"]', 'invalid@seeg.sn');
    await page.fill('input[name="password"]', 'wrongpassword');

    // Cliquer sur le bouton de connexion
    await page.click('button[type="submit"]');

    // Vérifier l'affichage du message d'erreur
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="error-message"]')).toContainText(
      'Identifiants invalides'
    );
  });

  test('devrait valider le format de l\'email', async ({ page }) => {
    await page.goto('/login');

    // Entrer un email invalide
    await page.fill('input[name="email"]', 'invalid-email');
    await page.fill('input[name="password"]', 'password123');

    // Cliquer sur le bouton de connexion
    await page.click('button[type="submit"]');

    // Vérifier l'affichage de l'erreur de validation
    await expect(page.locator('[data-testid="email-error"]')).toBeVisible();
  });

  test('devrait permettre la déconnexion', async ({ page }) => {
    // Se connecter d'abord
    await page.goto('/login');
    await page.fill('input[name="email"]', 'admin@seeg.sn');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/admin/dashboard');

    // Cliquer sur le menu utilisateur
    await page.click('[data-testid="user-menu"]');

    // Cliquer sur le bouton de déconnexion
    await page.click('[data-testid="logout-button"]');

    // Vérifier la redirection vers la page de connexion
    await expect(page).toHaveURL('/login');
  });
});
