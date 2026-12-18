import type { Dispatch, SetStateAction } from 'react';
import type { useAuth } from '../../context/AuthContext';
import type { NavItem } from '../../types';

export interface HeaderProps {
  currentView: 'public' | 'private' | 'team' | 'admin';
  setCurrentView: (view: 'public' | 'private' | 'team' | 'admin') => void;
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export type CurrentUser = ReturnType<typeof useAuth>['currentUser'];
export type Logout = ReturnType<typeof useAuth>['logout'];
export type BooleanSetter = Dispatch<SetStateAction<boolean>>;

export interface HeaderControlsProps {
  currentView: HeaderProps['currentView'];
  setCurrentView: HeaderProps['setCurrentView'];
  currentPath: string;
  onNavigate?: (path: string) => void;
  currentUser: CurrentUser;
  logout: Logout;
  isAuthorizedAdmin: boolean;
  isAuthorizedTeam: boolean;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: BooleanSetter;
  userDropdownOpen: boolean;
  setUserDropdownOpen: BooleanSetter;
  handleNavClick: (url: string) => void;
}

export interface DesktopNavigationProps {
  allowedNavItems: NavItem[];
  currentView: HeaderProps['currentView'];
  currentPath: string;
  openDesktopDropdown: string | null;
  setOpenDesktopDropdown: Dispatch<SetStateAction<string | null>>;
  handleNavClick: (url: string) => void;
  getLabelForNavKey: (key: string) => string;
  isMeasuring?: boolean;
}
