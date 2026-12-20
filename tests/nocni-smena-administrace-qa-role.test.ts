import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ADMIN_NAV_SECTIONS, canAccessAdminTab, getAllAdminItems,
} from '../src/config/adminNavigation.ts';
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

describe('Noční směna: administrace duplicity, placeholdery, QA role', () => {
  test('menu nemá duplicitní id, názvy ani cesty', () => {
    const items = getAllAdminItems();
    for (const key of ['id', 'title'] as const) {
      const values = items.map((i) => i[key]);
      assert.equal(new Set(values).size, values.length, `duplicitní ${key}`);
    }
    const paths = items.map((i) => i.path).filter(Boolean);
    assert.equal(new Set(paths).size, paths.length, 'duplicitní path');
    const sectionIds = ADMIN_NAV_SECTIONS.map((s) => s.id);
    assert.equal(new Set(sectionIds).size, sectionIds.length);
  });

  test('záložka z URL neobejde roli: trezor jen majitel, QA jen admin+', () => {
    assert.equal(canAccessAdminTab('SUPER_ADMIN_OWNER', 'trezor'), true);
    assert.equal(canAccessAdminTab('SUPER_ADMIN', 'trezor'), false);
    assert.equal(canAccessAdminTab('ADMIN', 'trezor'), false);
    assert.equal(canAccessAdminTab('ADMIN', 'qa'), true);
    assert.equal(canAccessAdminTab('SUPER_ADMIN_OWNER', 'qa'), true);
    assert.equal(canAccessAdminTab('CONTENT_MANAGER', 'qa'), false);
    assert.equal(canAccessAdminTab('MODERATOR', 'users'), false);
    assert.equal(canAccessAdminTab('USER', 'overview'), false);
    assert.equal(canAccessAdminTab(undefined, 'overview'), false);
  });

  test('specializované role vidí jen své oblasti, aliasy podle cíle', () => {
    assert.equal(canAccessAdminTab('CONTENT_MANAGER', 'cms'), true);
    assert.equal(canAccessAdminTab('CONTENT_MANAGER', 'page-builder'), true);
    assert.equal(canAccessAdminTab('CONTENT_MANAGER', 'theme'), true);
    assert.equal(canAccessAdminTab('LEGAL_EDITOR', 'esbirka'), true);
    assert.equal(canAccessAdminTab('LEGAL_EDITOR', 'cms'), false);
    assert.equal(canAccessAdminTab('MODERATOR', 'schvalovani-kontaktu'), true);
    assert.equal(canAccessAdminTab('ADMIN', 'copilot'), true);
    assert.equal(canAccessAdminTab('CONTENT_MANAGER', 'copilot'), false);
    assert.equal(canAccessAdminTab('ADMIN', 'audits'), true);
    assert.equal(canAccessAdminTab('ADMIN', 'vps'), false);
    assert.equal(canAccessAdminTab('SUPER_ADMIN', 'vps'), true);
    assert.equal(canAccessAdminTab('ADMIN', 'experimenty'), false);
    assert.equal(canAccessAdminTab('ADMIN', 'experimenty', true), true);
  });

  test('dashboard guard používá canAccessAdminTab před vykreslením', () => {
    const dash = read('src/components/admin/AdminDashboard.tsx');
    assert.ok(dash.includes('canAccessAdminTab(currentUser.role, activeTab'));
    assert.ok(dash.includes('Tato oblast není pro vaši roli dostupná'));
  });

  test('žádná samostatná AI identita v experimentech, žádný mrtvý odkaz #', () => {
    const exp = read('src/config/experimentalFeatures1.ts');
    assert.ok(!exp.includes("name: 'AI Council"));
    assert.ok(exp.includes('Sofie — více perspektiv'));
    const theme = read('src/components/admin/ThemeManager.tsx');
    assert.ok(!theme.includes('href="#"'));
  });

  test('QA backend dál vyžaduje roli na každé cestě', () => {
    const qa = read('src/routes/qaRoutes.ts');
    const routes = [...qa.matchAll(/router\.(get|post)\(/g)];
    const guarded = [...qa.matchAll(/requireRole\('(ADMIN|SUPER_ADMIN)'\)/g)];
    assert.ok(routes.length >= 15);
    assert.equal(guarded.length, routes.length);
  });
});
