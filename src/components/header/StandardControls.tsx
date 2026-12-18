import React from 'react';
import {
  Shield,
  User as UserIcon,
  ChevronDown,
  Menu,
  X,
  UserPlus,
  LogIn,
  LogOut,
  Briefcase,
  Users,
} from 'lucide-react';
import type { HeaderControlsProps } from './types';

export const StandardControls: React.FC<HeaderControlsProps> = ({
  currentView,
  setCurrentView,
  currentPath,
  onNavigate,
  currentUser,
  logout,
  isAuthorizedAdmin,
  isAuthorizedTeam,
  mobileMenuOpen,
  setMobileMenuOpen,
  userDropdownOpen,
  setUserDropdownOpen,
  handleNavClick,
}) => {
  return (
            <>
              {/* ORIGINAL STANDARD/DESKTOP CONTROLS */}
              {/* MENU Button */}
              <button
                id="header-desktop-menu-btn"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMobileMenuOpen(!mobileMenuOpen);
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-xs shadow-xs cursor-pointer transition-all active:scale-95"
                aria-label={mobileMenuOpen ? "Zavřít hlavní menu" : "Otevřít hlavní menu"}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? (
                  <X className="w-4 h-4 text-red-600" />
                ) : (
                  <Menu className="w-4 h-4 text-blue-600" />
                )}
                <span className="tracking-wide uppercase">MENU</span>
              </button>

              {/* View Switcher Buttons (only for authenticated users or when useful) */}
              {currentUser && (
                <div id="header-desktop-layer-switcher" className="hidden sm:flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-medium">
                  <button
                    id="header-layer-public-btn"
                    type="button"
                    onClick={() => {
                      setCurrentView('public');
                      handleNavClick(currentPath || '/');
                    }}
                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      currentView === 'public'
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Veřejnost
                  </button>
                  <button
                    id="header-layer-private-btn"
                    type="button"
                    onClick={() => {
                      setCurrentView('private');
                      if (onNavigate) onNavigate('/portal');
                    }}
                    className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer ${
                      currentView === 'private'
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserIcon className="w-3.5 h-3.5" />
                    <span>Můj Portál</span>
                  </button>
                  {isAuthorizedTeam && (
                    <button
                      id="header-layer-team-btn"
                      type="button"
                      onClick={() => {
                        setCurrentView('team');
                        if (onNavigate) onNavigate('/team');
                      }}
                      className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer ${
                        currentView === 'team'
                          ? 'bg-blue-800 text-white font-semibold shadow-xs'
                          : 'text-blue-700 hover:bg-blue-50'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Team</span>
                    </button>
                  )}
                  {isAuthorizedAdmin && (
                    <button
                      id="header-layer-admin-btn"
                      type="button"
                      onClick={() => setCurrentView('admin')}
                      className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer ${
                        currentView === 'admin'
                          ? 'bg-amber-500 text-white font-semibold shadow-xs'
                          : 'text-amber-700 hover:bg-amber-100'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>CMS</span>
                    </button>
                  )}
                </div>
              )}

              {/* Auth Controls */}
              {currentUser ? (
                <div className="relative user-dropdown-container">
                  <button
                    id="header-user-dropdown-btn"
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setUserDropdownOpen(!userDropdownOpen);
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--color-border,#e2e8f0)] bg-white hover:bg-slate-50 transition-colors text-xs cursor-pointer shadow-2xs"
                  >
                    <img
                      src={currentUser.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(currentUser.name)}`}
                      alt={currentUser.name}
                      className="w-6 h-6 rounded-full border border-slate-200"
                    />
                    <div className="text-left hidden md:block">
                      <span className="font-bold text-slate-900 block leading-tight truncate max-w-[110px]">
                        {currentUser.name}
                      </span>
                      <span className="text-[9px] text-blue-700 font-extrabold uppercase">{currentUser.role}</span>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {userDropdownOpen && (
                    <div id="header-user-dropdown-menu" className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-xs">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <span className="font-bold text-slate-900 block truncate">{currentUser.name}</span>
                        <span className="text-slate-500 text-[11px] block truncate">{currentUser.email}</span>
                        <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-800 rounded-md text-[10px] font-bold">
                          Role: {currentUser.role}
                        </span>
                      </div>

                      <button
                        id="header-user-dropdown-case"
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          if (onNavigate) onNavigate('/muj-pripad');
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2 font-medium text-slate-800 cursor-pointer"
                      >
                        <Briefcase className="w-4 h-4 text-blue-600" />
                        <span>Osobní spis / Můj případ</span>
                      </button>

                      <button
                        id="header-user-dropdown-profile"
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          if (onNavigate) onNavigate('/portal/profil');
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2 font-medium text-slate-800 cursor-pointer"
                      >
                        <UserIcon className="w-4 h-4 text-slate-600" />
                        <span>Můj profil (správa účtu)</span>
                      </button>

                      {isAuthorizedTeam && (
                        <button
                          id="header-user-dropdown-team"
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            if (onNavigate) onNavigate('/team');
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2 font-medium text-blue-700 cursor-pointer"
                        >
                          <Users className="w-4 h-4 text-blue-600" />
                          <span>Team Center (projekt)</span>
                        </button>
                      )}

                      {isAuthorizedAdmin && (
                        <button
                          id="header-user-dropdown-admin"
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            if (onNavigate) onNavigate('/administrace');
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center gap-2 font-medium text-amber-700 cursor-pointer"
                        >
                          <Shield className="w-4 h-4 text-amber-600" />
                          <span>Administrace</span>
                        </button>
                      )}

                      <div className="border-t border-slate-100 my-1" />

                      <button
                        id="header-user-dropdown-logout"
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          logout();
                          if (onNavigate) onNavigate('/login');
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-rose-50 flex items-center gap-2 font-bold text-rose-600 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 text-rose-500" />
                        <span>Odhlásit se</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div id="header-auth-buttons" className="flex items-center gap-2">
                  <button
                    id="header-login-btn"
                    type="button"
                    onClick={() => {
                      if (onNavigate) onNavigate('/login');
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-800 hover:bg-slate-100 transition-colors text-xs font-bold cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5 text-blue-600" />
                    <span>Přihlásit</span>
                  </button>

                  <button
                    id="header-register-btn"
                    type="button"
                    onClick={() => {
                      if (onNavigate) onNavigate('/registrace');
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--color-primary,#1e3a8a)] text-white hover:bg-blue-900 transition-colors text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-blue-200" />
                    <span>Registrace</span>
                  </button>
                </div>
              )}
            </>
  );
};
