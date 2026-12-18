import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

describe('Sloučení duplicitní administrace', () => {
  test('menu nemá duplicitní položky theme/copilot/audits', () => {
    const nav = read('src/config/adminNavigation.ts');
    for (const id of ['theme', 'copilot', 'audits']) assert.ok(!nav.includes(`id: '${id}',`), id);
    assert.ok(nav.includes('Vzhled & Branding'));
    assert.ok(nav.includes('QA, Copilot & Audit Syntéza'));
  });
  test('sloučené managery existují a dashboard je používá, aliasy tabů zůstávají', () => {
    const dash = read('src/components/admin/AdminDashboard.tsx');
    assert.ok(dash.includes('AppearanceManager') && dash.includes('AuditManager'));
    assert.ok(dash.includes("activeTab === 'theme'") && dash.includes("activeTab === 'audits'"));
    const merged = read('src/components/admin/MergedManagers.tsx');
    for (const c of ['BrandingManager', 'ThemeManager', 'AuditLogViewer', 'AuditCenter']) assert.ok(merged.includes(c), c);
  });
  test('mrtvý SynthesisProjectControlCenter s falešným alertem je pryč', () => {
    assert.ok(!existsSync(new URL('../src/components/admin/control-center/SynthesisProjectControlCenter.tsx', import.meta.url)));
  });
  test('každá položka menu má vykreslení v dashboardu', () => {
    const nav = read('src/config/adminNavigation.ts');
    const dash = read('src/components/admin/AdminDashboard.tsx');
    const ids = [...nav.matchAll(/^\s+id: '([a-z-]+)',/gm)].map(m => m[1]).filter(id => !id.startsWith('sec-'));
    assert.ok(ids.length >= 25, String(ids.length));
    for (const id of ids) assert.ok(dash.includes(`'${id}'`), `chybí vykreslení: ${id}`);
  });
});
