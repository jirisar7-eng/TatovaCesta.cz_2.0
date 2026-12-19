import { describe, it, expect } from 'vitest';
import { NAVIGATION_ITEMS, getVisibleNavItems } from '../src/config/navigation';
import {
  groupMenuCategories,
  categoryIdForPath,
  searchMenuItems,
  normalizeMenuText,
} from '../src/components/layout/megaMenuSearch';
import fs from 'fs';

const mega = () => fs.readFileSync('src/components/layout/MegaMenu.tsx', 'utf8');
const groupsFor = (role: string | null) =>
  groupMenuCategories(
    getVisibleNavItems(NAVIGATION_ITEMS, { isAuthenticated: !!role, role }),
  );

describe('menu', () => {
  it('žádná duplicitní kategorie Domů ani Veřejný portál', () => {
    expect(NAVIGATION_ITEMS.some(i => i.id === 'cat-home')).toBe(false);
    expect(mega()).not.toContain('Veřejný portál');
    expect(mega()).toContain('aria-expanded');
  });

  it('veřejné odkazy bez duplicit URL', () => {
    const items = getVisibleNavItems(NAVIGATION_ITEMS, { isAuthenticated: false });
    const urls = items.filter(i => i.parentId).map(i => i.url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('odhlášení je v menu jen jednou a není položkou navigace', () => {
    expect(NAVIGATION_ITEMS.some(i => i.url === '/logout')).toBe(false);
    expect(mega().match(/<span>Odhlásit se<\/span>/g)).toHaveLength(1);
    // jméno uživatele se ukazuje jednou, ne v tlačítku Můj portál
    expect(mega()).not.toContain('Můj portál ({currentUser.name})');
    expect(mega()).toContain('Přihlášen: {currentUser.name}');
    // staré položky z DB CMS se do menu nesmí vrátit
    const useHeader = fs.readFileSync('src/components/header/useHeader.ts', 'utf8');
    expect(useHeader).toContain("normUrl === '/logout'");
    expect(useHeader).toContain("dbItem.id === 'cat-home'");
  });

  it('kategorie se rozbalují na všech velikostech, vždy jen jedna', () => {
    const src = mega();
    // dřív: na sm+ byly všechny kategorie trvale rozbalené (sm:flex)
    expect(src).not.toContain('sm:flex');
    expect(src).toContain('aria-controls');
    expect(src).toContain('categoryIdForPath');
    // text min. 14 px: žádné text-xs v menu
    expect(src).not.toContain('text-xs');
  });

  it('hledání v menu funguje bez diakritiky i víceslovně', () => {
    const groups = groupsFor(null);
    expect(normalizeMenuText('Výživné ŘÍZENÍ')).toBe('vyzivne rizeni');
    const vyzivne = searchMenuItems(groups, 'vyzivne');
    expect(vyzivne[0]?.item.url).toBe('/kalkulacka-vyzivneho');
    const ospod = searchMenuItems(groups, 'pruvodce ospod');
    expect(ospod.map(r => r.item.url)).toContain('/ospod');
    expect(searchMenuItems(groups, 'neexistujici-vec-xyz')).toHaveLength(0);
    expect(searchMenuItems(groups, '  ')).toHaveLength(0);
  });

  it('hledání respektuje oprávnění: anonym nenajde soukromé ani admin položky', () => {
    const anon = groupsFor(null);
    expect(searchMenuItems(anon, 'soukrome zpravy')).toHaveLength(0);
    expect(searchMenuItems(anon, 'administrace')).toHaveLength(0);
    const user = groupsFor('USER');
    expect(searchMenuItems(user, 'soukrome zpravy')[0]?.item.url).toBe('/portal/zpravy');
    expect(searchMenuItems(user, 'administrace')).toHaveLength(0);
  });

  it('majitel (SUPER_ADMIN_OWNER) vidí Administraci včetně Serveru a Cockpitu', () => {
    const owner = groupsFor('SUPER_ADMIN_OWNER');
    const admin = owner.find(g => g.category.id === 'cat-10');
    expect(admin).toBeTruthy();
    expect(admin!.items.map(i => i.url)).toContain('/admin/vps');
    expect(searchMenuItems(owner, 'cockpit')[0]?.item.url).toBe('/admin/vps');
  });

  it('kategorie nejsou obří a aktuální stránka určí výchozí rozbalení', () => {
    const owner = groupsFor('SUPER_ADMIN_OWNER');
    for (const group of owner) {
      expect(group.items.length, group.category.labelKey).toBeLessThanOrEqual(12);
    }
    expect(categoryIdForPath(owner, '/judikatura')).toBe('cat-pravo');
    expect(categoryIdForPath(owner, '/portal/zpravy')).toBe('cat-9');
    expect(categoryIdForPath(owner, '/neexistuje')).toBeNull();
  });

  it('AI kategorie nese Sofii, ne cizí AI identity', () => {
    const labels = NAVIGATION_ITEMS.map(i => i.labelKey).join(' ');
    expect(labels).toContain('Sofie a AI pomoc');
    expect(labels).not.toMatch(/Copilot|Orion|Case Manager|Tickety/);
  });
});
