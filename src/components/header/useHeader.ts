import { apiFetch } from '../../utils/apiClient';
import { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useText } from '../../context/TextContext';
import { NavItem } from '../../types';
import { NAVIGATION_ITEMS, getVisibleNavItems, deduplicateNavItems, normalizeNavUrl } from '../../config/navigation';
import type { HeaderProps } from './types';

const FALLBACK_NAV_ITEMS: NavItem[] = NAVIGATION_ITEMS;

export function useHeader({
  setCurrentView,
  onNavigate,
}: Pick<HeaderProps, 'setCurrentView' | 'onNavigate'>) {
  const { currentUser, switchUser, hasRole, logout } = useAuth();
  const { t } = useText();
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [navItems, setNavItems] = useState<NavItem[]>([]);
  const [openDesktopDropdown, setOpenDesktopDropdown] = useState<string | null>(null);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      setOpenDesktopDropdown(null);
      const target = e.target as HTMLElement;
      
      const isHeaderClick = target.closest('header');
      const isUserDropdownClick = target.closest('.user-dropdown-container');

      if (mobileMenuOpen && !isHeaderClick) {
        setMobileMenuOpen(false);
      }
      
      if (userDropdownOpen && !isUserDropdownClick) {
        setUserDropdownOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpenDesktopDropdown(null);
      setMobileMenuOpen(false);
      setUserDropdownOpen(false);
    };
    window.addEventListener('click', handleGlobalClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [mobileMenuOpen, userDropdownOpen]);

  const isAuthorizedAdmin =
    hasRole('ADMIN') ||
    hasRole('SUPER_ADMIN') ||
    hasRole('SYSTEM_ADMIN');

  const isAuthorizedTeam =
    hasRole('VOLUNTEER') ||
    hasRole('VERIFIED_CONTRIBUTOR') ||
    hasRole('MODERATOR') ||
    hasRole('LEGAL_EDITOR') ||
    hasRole('CONTENT_MANAGER') ||
    hasRole('ADMIN') ||
    hasRole('SUPER_ADMIN') ||
    hasRole('SYSTEM_ADMIN');

  const effectiveNavItems = useMemo(() => {
    const raw = navItems && navItems.length > 0 ? navItems : FALLBACK_NAV_ITEMS;
    return deduplicateNavItems(raw);
  }, [navItems]);

  const allowedNavItems = useMemo(() => {
    return getVisibleNavItems(effectiveNavItems, {
      isAuthenticated: !!currentUser,
      role: currentUser?.role || null,
    });
  }, [effectiveNavItems, currentUser]);

  useEffect(() => {
    Promise.all([
      apiFetch('/api/cms/nav').then((res) => (res.ok ? res.json() : [])).catch(() => []),
      apiFetch('/api/custom-modules?all=false').then((res) => (res.ok ? res.json() : [])).catch(() => []),
    ]).then(([navData, customMods]: [NavItem[], any[]]) => {
      // 1. Authoritative canonical source of truth for navigation structure
      let baseNav = deduplicateNavItems([...FALLBACK_NAV_ITEMS]);

      // 2. If custom DB nav items exist, only add non-duplicate custom items
      if (Array.isArray(navData) && navData.length > 0) {
        const canonicalUrls = new Set(baseNav.map((n) => normalizeNavUrl(n.url)));
        const canonicalIds = new Set(baseNav.map((n) => n.id));

        navData.forEach((dbItem) => {
          const normUrl = normalizeNavUrl(dbItem.url);
          // Stare zaznamy z DB se nesmi vratit: odhlaseni je jednou
          // v paticce menu a kategorie Domu/Verejnost uz neexistuje.
          if (normUrl === '/logout' || dbItem.id === 'cat-home' || dbItem.id === 'sub-9-4') return;
          if (!dbItem.parentId && (normUrl === '/' || normUrl === '/verejny-portal')) return;
          // Only append if it's not already covered by canonical ID or canonical URL
          if (!canonicalIds.has(dbItem.id) && !canonicalUrls.has(normUrl)) {
            baseNav.push({ ...dbItem, url: normUrl });
            canonicalIds.add(dbItem.id);
            canonicalUrls.add(normUrl);
          }
        });
      }

      // 3. Add active custom modules if not already present
      if (Array.isArray(customMods) && customMods.length > 0) {
        const menuMods = customMods.filter((m) => m.isActive && m.showInMenu);
        menuMods.forEach((m, idx) => {
          const modUrl = normalizeNavUrl(`/${m.slug}`);
          const modId = `custom-mod-${m.id}`;
          if (!baseNav.some((n) => normalizeNavUrl(n.url) === modUrl || n.id === modId)) {
            baseNav.push({
              id: modId,
              labelKey: m.title,
              url: modUrl,
              order: 18 + idx,
              target: '_self',
              isExternal: false,
              parentId: 'cat-1',
            });
          }
        });
      }

      // 4. Final deduplication pass & sort
      const finalNav = deduplicateNavItems(baseNav).sort((a, b) => (a.order || 0) - (b.order || 0));
      setNavItems(finalNav);
    });
  }, []);

  const handleNavClick = (url: string) => {
    if (url === '/logout') {
      logout();
      if (onNavigate) {
        onNavigate('/');
      } else {
        window.location.href = '/';
      }
      return;
    }
    if (url === '/verejny-portal') {
      url = '/';
    }
    setCurrentView('public');
    setMobileMenuOpen(false);
    if (onNavigate) {
      onNavigate(url);
    } else {
      window.history.pushState({}, '', url);
      window.dispatchEvent(new Event('popstate'));
    }
  };

  const getLabelForNavKey = (key: string) => {
    const defaultMap: Record<string, string> = {
      'nav.home': 'Domů',
      'nav.about': 'O projektu',
      'nav.situations': 'Životní situace',
      'nav.articles': 'Články & Judikatura',
      'nav.faq': 'Časté dotazy',
      'nav.volunteering': 'Dobrovolnictví',
      'nav.contact': 'Kontakt',
      'nav.legal': 'Právní poradna',
      'nav.modules': 'Moduly',
      'nav.compliance': 'Compliance',
    };
    return t(key, defaultMap[key] || key);
  };

  // 1. Media query capability listeners
  const getMediaCapabilities = () => {
    if (typeof window === 'undefined') return { hasHover: true, isPointerFine: true };
    const hasHover = window.matchMedia('(hover: hover)').matches;
    const isPointerFine = window.matchMedia('(pointer: fine)').matches;
    return { hasHover, isPointerFine };
  };

  const [capabilities, setCapabilities] = useState(() => getMediaCapabilities());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hoverQuery = window.matchMedia('(hover: hover)');
    const pointerQuery = window.matchMedia('(pointer: fine)');

    const onChange = () => {
      setCapabilities({
        hasHover: hoverQuery.matches,
        isPointerFine: pointerQuery.matches,
      });
    };

    if (hoverQuery.addEventListener) {
      hoverQuery.addEventListener('change', onChange);
      pointerQuery.addEventListener('change', onChange);
    } else {
      hoverQuery.addListener(onChange);
      pointerQuery.addListener(onChange);
    }

    return () => {
      if (hoverQuery.removeEventListener) {
        hoverQuery.removeEventListener('change', onChange);
        pointerQuery.removeEventListener('change', onChange);
      } else {
        hoverQuery.removeListener(onChange);
        pointerQuery.removeListener(onChange);
      }
    };
  }, []);

  // 2. Refs for layout elements
  const containerRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const navMeasureRef = useRef<HTMLElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  // 3. Dimensions tracking state
  // Počáteční šířka z okna, aby mobil při prvním vykreslení neprobliknul
  // tabletovou/desktopovou variantou hlavičky (a naopak).
  const [dimensions, setDimensions] = useState({
    containerWidth: typeof window === 'undefined' ? 0 : window.innerWidth,
    logoWidth: 0,
    navWidth: 0,
    rightWidth: 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateDimensions = () => {
      setDimensions({
        containerWidth: containerRef.current?.getBoundingClientRect().width || 0,
        logoWidth: logoRef.current?.getBoundingClientRect().width || 0,
        navWidth: navMeasureRef.current?.getBoundingClientRect().width || 0,
        rightWidth: rightRef.current?.getBoundingClientRect().width || 0,
      });
    };

    updateDimensions();

    const observer = new ResizeObserver(() => {
      updateDimensions();
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    window.addEventListener('resize', updateDimensions);
    window.addEventListener('orientationchange', updateDimensions);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateDimensions);
      window.removeEventListener('orientationchange', updateDimensions);
    };
  }, [allowedNavItems]);

  // 4. Decision logic
  const isSpaceSufficient =
    dimensions.containerWidth > 0 &&
    dimensions.containerWidth >= dimensions.logoWidth + dimensions.navWidth + dimensions.rightWidth + 48;

  const showDesktopNav =
    capabilities.hasHover &&
    capabilities.isPointerFine &&
    isSpaceSufficient;

  return {
    currentUser,
    logout,
    userDropdownOpen,
    setUserDropdownOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
    registerModalOpen,
    setRegisterModalOpen,
    openDesktopDropdown,
    setOpenDesktopDropdown,
    isAuthorizedAdmin,
    isAuthorizedTeam,
    effectiveNavItems,
    allowedNavItems,
    handleNavClick,
    getLabelForNavKey,
    containerRef,
    logoRef,
    navMeasureRef,
    rightRef,
    dimensions,
    showDesktopNav,
  };
}
