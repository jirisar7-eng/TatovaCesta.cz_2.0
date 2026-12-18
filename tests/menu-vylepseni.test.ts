import { describe, it, expect } from 'vitest';
import { NAVIGATION_ITEMS, getVisibleNavItems } from '../src/config/navigation';
import fs from 'fs';
describe('menu', () => {
  it('žádná duplicitní kategorie Domů ani Veřejný portál', () => {
    expect(NAVIGATION_ITEMS.some(i => i.id === 'cat-home')).toBe(false);
    const mega = fs.readFileSync('src/components/layout/MegaMenu.tsx', 'utf8');
    expect(mega).not.toContain('Veřejný portál');
    expect(mega).toContain('aria-expanded');
  });
  it('veřejné odkazy bez duplicit URL', () => {
    const items = getVisibleNavItems(NAVIGATION_ITEMS, { isAuthenticated: false });
    const urls = items.filter(i => i.parentId).map(i => i.url);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
