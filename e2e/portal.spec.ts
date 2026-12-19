import { test, expect } from '@playwright/test';

// Skutečné E2E smoke testy portálu (19. 12. 2026) místo dřívějšího
// placeholderu expect(true). Běží proti běžícímu serveru:
// E2E_BASE_URL, výchozí http://127.0.0.1:3000 (v produkci je
// nastavuje testRunnerService, lokálně jde namířit kamkoli).
// Jen veřejné stránky a veřejné API, žádná osobní data.

test.describe('Táta má právo — veřejný portál', () => {
  test('úvodní stránka se načte a nese název portálu', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.ok()).toBeTruthy();
    await expect(page).toHaveTitle(/Táta má právo/);
    await expect(page.locator('body')).toContainText('Táta má právo');
  });

  test('veřejný profil Sofie je viditelný bez přihlášení', async ({ page }) => {
    const response = await page.goto('/sofie');
    expect(response?.ok()).toBeTruthy();
    await expect(page.locator('body')).toContainText('Sofie');
    await expect(page.locator('body')).toContainText('AI asistentka');
  });

  test('rozcestník projektů Synthesis se načte', async ({ page }) => {
    const response = await page.goto('/projekty');
    expect(response?.ok()).toBeTruthy();
    await expect(page.locator('body')).toContainText('Synthesis');
  });

  test('knihovna studií se načte', async ({ page }) => {
    const response = await page.goto('/studie');
    expect(response?.ok()).toBeTruthy();
    await expect(page.locator('body')).toContainText(/studi/i);
  });

  test('API health odpovídá ok', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.status).toBe('ok');
  });

  test('API publikovaných studií vrací seznam (ne 404)', async ({ request }) => {
    const response = await request.get('/api/cms/studies?status=PUBLISHED');
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(Array.isArray(body)).toBeTruthy();
    expect(body.length).toBeGreaterThan(0);
  });
});
