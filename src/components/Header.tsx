import React from 'react';
import { Globe } from 'lucide-react';
import { RegisterModal } from './public/RegisterModal';
import { Logo } from './common/Logo';
import { MegaMenu } from './layout/MegaMenu';
import type { HeaderProps } from './header/types';
import { useHeader } from './header/useHeader';
import { DesktopNavigation } from './header/DesktopNavigation';
import { CompactControls } from './header/CompactControls';
import { StandardControls } from './header/StandardControls';

export const Header: React.FC<HeaderProps> = ({
  currentView,
  setCurrentView,
  currentPath = '/',
  onNavigate,
}) => {
  const {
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
  } = useHeader({ setCurrentView, onNavigate });

  return (
    <header id="main-app-header" className="sticky top-0 z-40 bg-[var(--color-surface,#ffffff)] border-b border-[var(--color-border,#e2e8f0)] shadow-xs">
      <div ref={containerRef} className="relative max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-1.5 sm:gap-3">
        {/* Brand / Logo */}
        <div ref={logoRef} className="shrink-0 min-w-0 flex items-center">
          <Logo
            variant="full"
            size="md"
            compactOnMobile
            className="cursor-pointer"
            onClick={() => handleNavClick('/')}
          />
        </div>

        {/* CMS Dynamic Navigation Links (Desktop) */}
        {showDesktopNav && (
          <nav id="header-desktop-nav" className="flex items-center gap-5 text-xs sm:text-sm font-medium">
            <DesktopNavigation
              allowedNavItems={allowedNavItems}
              currentView={currentView}
              currentPath={currentPath}
              openDesktopDropdown={openDesktopDropdown}
              setOpenDesktopDropdown={setOpenDesktopDropdown}
              handleNavClick={handleNavClick}
              getLabelForNavKey={getLabelForNavKey}
              isMeasuring={false}
            />
          </nav>
        )}

        {/* Hidden measuring wrapper to compute exact dynamic navigation width without displaying it */}
        <div className="absolute pointer-events-none invisible left-[-9999px] top-[-9999px] flex whitespace-nowrap">
          <nav ref={navMeasureRef} className="flex items-center gap-5 text-xs sm:text-sm font-medium">
            <DesktopNavigation
              allowedNavItems={allowedNavItems}
              currentView={currentView}
              currentPath={currentPath}
              openDesktopDropdown={openDesktopDropdown}
              setOpenDesktopDropdown={setOpenDesktopDropdown}
              handleNavClick={handleNavClick}
              getLabelForNavKey={getLabelForNavKey}
              isMeasuring={true}
            />
          </nav>
        </div>

        {/* Layer Switcher & User Control */}
        <div ref={rightRef} className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Zeměkoule až od 480 px: na užším mobilu je v menu (Jazyky),
              jinak logo + 4 ikony přetečou a profil se ořízne. */}
          <a
            href="/jazyky"
            onClick={(e) => { e.preventDefault(); handleNavClick('/jazyky'); }}
            aria-label="Jazyky / Languages / Мови"
            title="Jazyky / Languages"
            className="hidden min-[480px]:inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Globe className="w-5 h-5" aria-hidden="true" />
          </a>
          {dimensions.containerWidth > 0 && dimensions.containerWidth < 640 ? (
            <CompactControls
              currentView={currentView}
              setCurrentView={setCurrentView}
              currentPath={currentPath}
              onNavigate={onNavigate}
              currentUser={currentUser}
              logout={logout}
              isAuthorizedAdmin={isAuthorizedAdmin}
              isAuthorizedTeam={isAuthorizedTeam}
              mobileMenuOpen={mobileMenuOpen}
              setMobileMenuOpen={setMobileMenuOpen}
              userDropdownOpen={userDropdownOpen}
              setUserDropdownOpen={setUserDropdownOpen}
              handleNavClick={handleNavClick}
              dimensions={dimensions}
            />
          ) : (
            <StandardControls
              currentView={currentView}
              setCurrentView={setCurrentView}
              currentPath={currentPath}
              onNavigate={onNavigate}
              currentUser={currentUser}
              logout={logout}
              isAuthorizedAdmin={isAuthorizedAdmin}
              isAuthorizedTeam={isAuthorizedTeam}
              mobileMenuOpen={mobileMenuOpen}
              setMobileMenuOpen={setMobileMenuOpen}
              userDropdownOpen={userDropdownOpen}
              setUserDropdownOpen={setUserDropdownOpen}
              handleNavClick={handleNavClick}
            />
          )}
        </div>
      </div>

      {/* Dynamic Portal Navigation MegaMenu Overlay */}
      <MegaMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        currentPath={currentPath}
        onNavigate={handleNavClick}
        isAuthorizedAdmin={isAuthorizedAdmin}
        items={effectiveNavItems}
      />
      {/* Register Wizard Modal */}
      <RegisterModal
        isOpen={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        onSuccess={() => {
          setCurrentView('private');
          if (onNavigate) onNavigate('/portal/profil');
        }}
        onNavigateToDoc={(path) => {
          setRegisterModalOpen(false);
          setCurrentView('public');
          if (onNavigate) onNavigate(path);
        }}
      />
    </header>
  );
};
export default Header;
