import { test, expect, type Page } from '@playwright/test';

// E2E návrh administrace RBAC (20. 12. 2026). Běží jen s dedikovanými
// testovacími účty v prostředí, nikdy s produkčními údaji Jiřího:
//   E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD          (role ADMIN, MFA hotové)
//   E2E_CONTENT_EMAIL / E2E_CONTENT_PASSWORD      (role CONTENT_MANAGER)
//   E2E_BASE_URL                                  (výchozí 127.0.0.1:3000)
// Bez účtů se testy pravdivě přeskočí (SKIP = NOT_VERIFIED, ne PASS).
// Hesla se nikdy nelogují ani neukládají do repozitáře.

const admin = { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD };
const content = { email: process.env.E2E_CONTENT_EMAIL, password: process.env.E2E_CONTENT_PASSWORD };

async function login(page: Page, email: string, password: string) {
  await page.goto('/prihlaseni');
  await page.getByLabel(/e-?mail/i).fill(email);
  await page.getByLabel(/heslo/i).fill(password);
  await page.getByRole('button', { name: /přihlásit/i }).click();
  await page.waitForLoadState('networkidle');
}

test.describe('Administrace RBAC — přímé URL záložek', () => {
  test('nepřihlášený API požadavek na QA vrací 401', async ({ request }) => {
    const res = await request.get('/api/admin/qa/dashboard');
    expect(res.status()).toBe(401);
  });

  test('CONTENT_MANAGER: ?tab=qa a ?tab=trezor se nevykreslí, API QA vrací 403', async ({ page }) => {
    test.skip(!content.email || !content.password, 'Chybí E2E_CONTENT_* testovací účet (NOT_VERIFIED).');
    await login(page, content.email!, content.password!);
    for (const tab of ['qa', 'trezor', 'users']) {
      await page.goto(`/administrace?tab=${tab}`);
      await expect(page.locator('body')).toContainText('Tato oblast není pro vaši roli dostupná');
    }
    const status = await page.evaluate(async () => (await fetch('/api/admin/qa/dashboard')).status);
    expect(status).toBe(403);
    // Vlastní oblast naopak funguje.
    await page.goto('/administrace?tab=cms');
    await expect(page.locator('body')).not.toContainText('Tato oblast není pro vaši roli dostupná');
  });

  test('ADMIN: QA záložka i API fungují, trezor zůstává jen majiteli', async ({ page }) => {
    test.skip(!admin.email || !admin.password, 'Chybí E2E_ADMIN_* testovací účet (NOT_VERIFIED).');
    await login(page, admin.email!, admin.password!);
    await page.goto('/administrace?tab=qa');
    await expect(page.locator('body')).not.toContainText('Tato oblast není pro vaši roli dostupná');
    const status = await page.evaluate(async () => (await fetch('/api/admin/qa/dashboard')).status);
    expect(status).toBe(200);
    await page.goto('/administrace?tab=trezor');
    await expect(page.locator('body')).toContainText('Tato oblast není pro vaši roli dostupná');
  });
});
