import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getVisibleAdminSections } from '../src/config/adminNavigation';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// Vylepšení přehledu administrace 19. 12. 2026 (Jiřího výpis):
// přehled ukazoval zastaralé „stav Fáze 1", „Architektonický stav
// FÁZE 1 & Redesign FÁZE 3B", „Multi-AI Agent", neověřené
// „100% Core kompatibilní", gramaticky špatné „1 položek" a všechny
// oblasti všem rolím. Nově: živý stav z /api/health, pravdivé počty,
// upozornění, rychlé akce a oblasti filtrované podle role.
describe('Přehled administrace vylepšený', () => {
  const overview = read('src/components/admin/AdminOverview.tsx');
  const dashboard = read('src/components/admin/AdminDashboard.tsx');
  const nav = read('src/config/adminNavigation.ts');

  it('přehled je vlastní komponenta a dashboard ji používá', () => {
    assert.match(dashboard, /<AdminOverview/);
    assert.doesNotMatch(dashboard, /Architektonický stav/);
  });

  it('živý stav se ověřuje přes /api/health, bez vymyšlených tvrzení', () => {
    assert.match(overview, /fetch\('\/api\/health', \{ cache: 'no-store' \}\)/);
    assert.match(overview, /Databáze připojená/);
    assert.match(overview, /Databáze nedostupná/);
    assert.match(overview, /Co potřebuje pozornost/);
    assert.doesNotMatch(overview, /100% Core|FÁZE|Multi-AI|port 3000/);
  });

  it('Sofie je hlavní AI, okamžitý asistent pravdivě označený', () => {
    assert.match(overview, /Hlavní AI projektu/);
    assert.match(overview, /není Sofie/);
  });

  it('české skloňování počtů a text minimálně 14 px', () => {
    assert.match(overview, /'1 položka'/);
    assert.match(overview, /položky/);
    assert.match(overview, /položek/);
    assert.doesNotMatch(overview, /text-\[1[01]px\]|text-xs/);
    assert.match(overview, /min-h-11/);
  });

  it('oblasti se filtrují podle role, trezor jen majiteli', () => {
    assert.match(overview, /getVisibleAdminSections\(currentUser\?\.role/);
    const owner = getVisibleAdminSections('SUPER_ADMIN_OWNER' as any, false);
    const ownerItems = owner.flatMap((s) => s.items.map((i) => i.id));
    assert.ok(ownerItems.includes('trezor'));
    assert.ok(ownerItems.includes('github'));
    const admin = getVisibleAdminSections('ADMIN' as any, false);
    const adminItems = admin.flatMap((s) => s.items.map((i) => i.id));
    assert.ok(!adminItems.includes('trezor'), 'ADMIN trezor nevidí');
    assert.ok(!adminItems.includes('github'), 'ADMIN GitHub Publisher nevidí');
    const moderator = getVisibleAdminSections('MODERATOR' as any, false);
    const modItems = moderator.flatMap((s) => s.items.map((i) => i.id));
    assert.ok(modItems.includes('schvalovani-kontaktu'));
    assert.ok(!modItems.includes('users'));
  });

  it('navigace už nemá zastaralé popisky', () => {
    assert.doesNotMatch(nav, /stav Fáze 1|Vercel DNS|\(připravováno\)/);
    assert.match(nav, /Živý stav portálu/);
    assert.match(nav, /FORPSI/);
  });

  it('changelog o vylepšení pravdivě informuje', () => {
    const changelog = read('src/config/changelog.ts');
    assert.match(changelog, /Přehled administrace vylepšený/);
  });
});
