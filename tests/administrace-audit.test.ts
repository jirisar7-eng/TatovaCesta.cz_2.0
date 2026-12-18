import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');

describe('Audit administrace 18. 12. 2026', () => {
  test('branding routy jsou registrované před /api 404 fallbackem', () => {
    const s = read('server.ts');
    assert.ok(s.indexOf("app.get('/api/public/branding'") < s.indexOf("app.use('/api', (req, res)"));
    assert.ok(s.indexOf("app.post('/api/admin/branding/reset'") < s.indexOf("app.use('/api', (req, res)"));
  });

  test('nastavení: citlivé klíče redigované a experimental jen SUPER_ADMIN', () => {
    const s = read('src/routes/legalGdprRoutes.ts');
    assert.ok(s.includes('SENSITIVE_SETTING_KEY'));
    assert.ok(s.includes("key.startsWith('experimental.')"));
    assert.ok(s.includes("'[skryto]'"));
  });

  test('control-plane vyžaduje ADMIN, ne jen přihlášení', () => {
    const s = read('src/routes/adminSystemRoutes.ts');
    const lines = s.split('\n').filter((l) => l.includes('/api/admin/control-plane'));
    assert.ok(lines.length >= 8);
    assert.ok(lines.every((l) => l.includes("requireRole('ADMIN')")), lines.join('\n'));
  });

  test('MFA výjimka nematchuje /media ani /memento substringem', () => {
    const s = read('src/middleware/authMiddleware.ts');
    assert.ok(!s.includes("req.path.includes('/me')"));
    assert.ok(s.includes('me$'));
  });

  test('neznámá požadovaná role je fail-closed', () => {
    assert.ok(read('src/services/authService.ts').includes('if (!(requiredRole in roleHierarchy)) return false;'));
  });

  test('blokace účtu hlídá self, SUPER_ADMIN cíl a posledního SUPER_ADMINa', () => {
    const s = read('src/services/userDataService.ts');
    assert.ok(s.includes('Nelze zablokovat vlastní účet.'));
    assert.ok(s.includes('posledního aktivního SUPER_ADMINa'));
    const r = read('src/routes/adminUsersRoutes.ts');
    assert.ok(r.includes("router.get('/api/roles', requireAuth"));
    assert.ok(r.includes("router.get('/api/permissions', requireAuth"));
  });

  test('seznam agentních tokenů existuje a nevrací hash', () => {
    const s = read('src/routes/agentApiRoutes.ts');
    assert.ok(s.includes("router.get('/admin/agent-tokens'"));
    const select = s.slice(s.indexOf('agentToken.findMany'), s.indexOf('agentToken.findMany') + 300);
    assert.ok(!select.includes('tokenHash'));
  });

  test('SettingsManager kontroluje res.ok a tvar dat', () => {
    const s = read('src/components/admin/SettingsManager.tsx');
    assert.ok(s.includes('if (!res.ok)'));
    assert.ok(s.includes('Array.isArray(data)'));
  });
});
