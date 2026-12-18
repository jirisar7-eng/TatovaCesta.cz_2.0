import React from 'react';
import {
  Shield,
  User as UserIcon,
  Menu,
  X,
  UserPlus,
  LogIn,
  LogOut,
  Briefcase,
  Globe,
  Users,
} from 'lucide-react';
import type { HeaderControlsProps } from './types';

interface CompactControlsProps extends HeaderControlsProps {
  dimensions: { containerWidth: number };
}

export const CompactControls: React.FC<CompactControlsProps> = ({
  currentView,
  setCurrentView,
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
  dimensions,
}) => {
  return (
            <>
              {/* COMPACT ICON NAVIGATION FOR MOBILE PORTRAIT */}
              
              {/* 1. MENU Button (Priority 1) */}
              <button
                id="header-mobile-menu-btn"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMobileMenuOpen(!mobileMenuOpen);
                }}
                className="flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 shadow-xs cursor-pointer transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                aria-label="Otevřít hlavní menu"
                aria-expanded={mobileMenuOpen}
                title="MENU"
              >
                {mobileMenuOpen ? (
                  <X className="w-5 h-5 text-red-600" />
                ) : (
                  <Menu className="w-5 h-5 text-blue-600" />
                )}
              </button>

              {/* 2. AUTHENTICATED: Avatar & Profile Menu */}
              {currentUser ? (
                <div className="relative user-dropdown-container">
                  <button
                    id="header-mobile-user-menu-btn"
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setUserDropdownOpen(!userDropdownOpen);
                    }}
                    className="flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 shadow-xs cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-blue-500"
                    aria-label="Uživatelské menu"
                    aria-expanded={userDropdownOpen}
                    title={currentUser.name}
                  >
                    <img
                      src={currentUser.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(currentUser.name)}`}
                      alt={currentUser.name}
                      className="w-7 h-7 rounded-full border border-slate-200"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                  {userDropdownOpen && (
                    <div id="header-mobile-user-dropdown" className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-xs">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <span className="font-bold text-slate-900 block truncate">{currentUser.name}</span>
                        <span className="text-slate-500 text-[11px] block truncate">{currentUser.email}</span>
                        <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-800 rounded-md text-[10px] font-bold">
                          Role: {currentUser.role}
                        </span>
                      </div>
                      <button
                        id="header-mobile-user-link-case"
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
                        id="header-mobile-user-link-profile"
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          if (onNavigate) onNavigate('/portal/profil');
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2 font-medium text-slate-800 cursor-pointer"
                      >
                        <UserIcon className="w-4 h-4 text-slate-600" />
                        <span>Můj profil</span>
                      </button>
                      {isAuthorizedTeam && (
                        <button
                          id="header-mobile-user-link-team"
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
                          id="header-mobile-user-link-admin"
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            if (onNavigate) onNavigate('/administrace');
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2 font-medium text-amber-700 cursor-pointer"
                        >
                          <Shield className="w-4 h-4 text-amber-600" />
                          <span>Administrace</span>
                        </button>
                      )}
                      <div className="border-t border-slate-100 my-1" />
                      <button
                        id="header-mobile-user-link-logout"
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
                /* UNATHENTICATED: Login & Register only */
                <>
                  {dimensions.containerWidth >= 280 && (
                    <button
                      id="header-mobile-login-btn"
                      type="button"
                      onClick={() => {
                        if (onNavigate) onNavigate('/login');
                      }}
                      className="flex items-center justify-center w-11 h-11 rounded-xl border border-slate-300 text-blue-700 bg-blue-50 hover:bg-blue-100 shadow-xs cursor-pointer transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      aria-label="Přihlásit se"
                      title="Přihlásit"
                    >
                      <LogIn className="w-5 h-5" />
                    </button>
                  )}
                  {dimensions.containerWidth >= 380 && (
                    <button
                      id="header-mobile-register-btn"
                      type="button"
                      onClick={() => {
                        if (onNavigate) onNavigate('/registrace');
                      }}
                      className="flex items-center justify-center w-11 h-11 rounded-xl bg-blue-800 text-white hover:bg-blue-950 shadow-xs cursor-pointer transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      aria-label="Registrace"
                      title="Registrace"
                    >
                      <UserPlus className="w-5 h-5" />
                    </button>
                  )}
                </>
              )}

              {/* 3. VEŘEJNOST (Priority 3/4) */}
              {dimensions.containerWidth >= 440 && (
                <button
                  id="header-mobile-public-btn"
                  type="button"
                  onClick={() => {
                    setCurrentView('public');
                    handleNavClick('/');
                  }}
                  className={`flex items-center justify-center w-11 h-11 rounded-xl border shadow-xs cursor-pointer transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    currentView === 'public'
                      ? 'bg-blue-800 text-white border-blue-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                  aria-label="Veřejnost"
                  title="Veřejnost"
                >
                  <Globe className="w-5 h-5" />
                </button>
              )}
            </>
  );
};
