// Hledání v hlavním menu (rozcestníku) — čisté funkce bez UI,
// aby šly testovat samostatně. Hledá bez diakritiky a velikosti
// písmen v názvech kategorií i položek; víceslovný dotaz musí
// sedět celý (každé slovo někde v názvu kategorie nebo položky).

import type { NavItem } from '../../types';

export interface MenuCategory {
  category: NavItem;
  items: NavItem[];
}

export interface MenuSearchResult {
  item: NavItem;
  categoryLabel: string;
}

export function normalizeMenuText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Seskupí viditelné položky do kategorií seřazených podle `order`. */
export function groupMenuCategories(items: NavItem[]): MenuCategory[] {
  const byOrder = (a: NavItem, b: NavItem) => (a.order || 0) - (b.order || 0);
  const children = new Map<string, NavItem[]>();
  for (const item of items) {
    if (!item.parentId) continue;
    const list = children.get(item.parentId) || [];
    list.push(item);
    children.set(item.parentId, list);
  }
  return items
    .filter((item) => !item.parentId && item.id !== 'nav-1')
    .sort(byOrder)
    .map((category) => ({
      category,
      items: (children.get(category.id) || []).sort(byOrder),
    }))
    .filter((group) => group.items.length > 0);
}

/** Kategorie, do které patří aktuální stránka (pro výchozí rozbalení). */
export function categoryIdForPath(groups: MenuCategory[], currentPath: string): string | null {
  for (const group of groups) {
    if (group.items.some((item) => item.url === currentPath)) return group.category.id;
  }
  return null;
}

/**
 * Výsledky hledání v menu. Prázdný dotaz = žádné výsledky
 * (UI pak ukazuje kategorie). Shoda v názvu položky má přednost
 * před shodou jen v názvu kategorie.
 */
export function searchMenuItems(groups: MenuCategory[], query: string): MenuSearchResult[] {
  const words = normalizeMenuText(query).split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const exact: MenuSearchResult[] = [];
  const viaCategory: MenuSearchResult[] = [];
  for (const group of groups) {
    const categoryText = normalizeMenuText(group.category.labelKey);
    for (const item of group.items) {
      const itemText = normalizeMenuText(item.labelKey);
      if (words.every((word) => itemText.includes(word))) {
        exact.push({ item, categoryLabel: group.category.labelKey });
      } else if (words.every((word) => `${categoryText} ${itemText}`.includes(word))) {
        viaCategory.push({ item, categoryLabel: group.category.labelKey });
      }
    }
  }
  return [...exact, ...viaCategory];
}
