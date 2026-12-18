import React from 'react';
import { NavItem } from '../../types';
import { ChevronDown } from 'lucide-react';
import type { DesktopNavigationProps } from './types';

export const DesktopNavigation: React.FC<DesktopNavigationProps> = ({
  allowedNavItems,
  currentView,
  currentPath,
  openDesktopDropdown,
  setOpenDesktopDropdown,
  handleNavClick,
  getLabelForNavKey,
  isMeasuring = false,
}) => {
    const parentItems = allowedNavItems.filter((item) => !item.parentId && item.id !== 'nav-1');
    const childItemsMap = allowedNavItems.reduce((acc, item) => {
      if (item.parentId) {
        if (!acc[item.parentId]) acc[item.parentId] = [];
        acc[item.parentId].push(item);
      }
      return acc;
    }, {} as Record<string, NavItem[]>);

    return (
      <>
      {parentItems.map((item, idx) => {
        const children = childItemsMap[item.id] || [];
        const isActive =
          currentView === 'public' &&
          (currentPath === item.url || (item.url !== '/' && currentPath.startsWith(item.url)));

        const isRightAligned = idx >= parentItems.length - 2;

        if (children.length > 0) {
          const isDropdownOpen = !isMeasuring && openDesktopDropdown === item.id;
          return (
            <div key={item.id} id={`nav-desktop-cat-${item.id}`} className="relative group py-2">
              <button
                id={`nav-desktop-btn-${item.id}`}
                type="button"
                onClick={isMeasuring ? undefined : (e) => {
                  e.stopPropagation();
                  setOpenDesktopDropdown(isDropdownOpen ? null : item.id);
                }}
                className={`flex items-center gap-1 transition-all py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-[var(--color-primary,#1e3a8a)] text-[var(--color-primary,#1e3a8a)] font-bold'
                    : 'border-transparent text-[var(--color-text,#1e293b)] hover:text-[var(--color-primary,#1e3a8a)]'
                }`}
              >
                <span>{getLabelForNavKey(item.labelKey)}</span>
                <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${isDropdownOpen ? 'rotate-180' : 'group-hover:rotate-180'}`} />
              </button>
              <div className={`absolute mt-1 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 min-w-[280px] max-h-[80vh] overflow-y-auto z-50 transition-all duration-200 ${isRightAligned ? 'right-0' : 'left-0'} ${
                isDropdownOpen ? 'block' : 'hidden group-hover:block'
              }`}>
                {children.map((subItem) => {
                  const isSubActive = currentView === 'public' && currentPath === subItem.url;
                  return (
                    <button
                      key={subItem.id}
                      id={`nav-desktop-sub-${subItem.id}`}
                      type="button"
                      onClick={isMeasuring ? undefined : () => {
                        handleNavClick(subItem.url);
                        setOpenDesktopDropdown(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-xs sm:text-sm transition-colors flex items-center justify-between cursor-pointer ${
                        isSubActive
                          ? 'bg-blue-50 text-[var(--color-primary,#1e3a8a)] font-bold'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-[var(--color-primary,#1e3a8a)]'
                      }`}
                    >
                      <span>{getLabelForNavKey(subItem.labelKey)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }

        return (
          <button
            key={item.id}
            id={`nav-desktop-link-${item.id}`}
            type="button"
            onClick={isMeasuring ? undefined : () => handleNavClick(item.url)}
            className={`transition-all py-1 border-b-2 whitespace-nowrap cursor-pointer ${
              isActive
                ? 'border-[var(--color-primary,#1e3a8a)] text-[var(--color-primary,#1e3a8a)] font-bold'
                : 'border-transparent text-[var(--color-text,#1e293b)] hover:text-[var(--color-primary,#1e3a8a)]'
            }`}
          >
            {getLabelForNavKey(item.labelKey)}
          </button>
        );
      })}
      </>
    );
};
