import React, { useState, useEffect, Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TextProvider } from './context/TextContext';
import { ThemeProvider } from './context/ThemeContext';
import { ModuleProvider } from './context/ModuleContext';
import { GlobalStartupLoader } from './components/common/GlobalStartupLoader';
import { LoadingScreen } from './components/common/LoadingScreen';

import { Header } from './components/Header';
import { Footer } from './components/Footer';

import { PublicPortal } from './components/public/PublicPortal';
import { LoginPage } from './components/public/LoginPage';
import { RegisterPage } from './components/public/RegisterPage';
import { BetaNoticeModal } from './components/public/BetaNoticeModal';
import { ComplianceModal } from './components/public/ComplianceModal';

// Těžké plochy (administrace, tým, soukromý portál) se načítají lazy,
// veřejný web je nepotřebuje v hlavním chunku.
const UserDashboard = lazy(() => import('./components/private/UserDashboard').then(m => ({ default: m.UserDashboard })));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const TeamCenterDashboard = lazy(() => import('./components/team/TeamCenterDashboard').then(m => ({ default: m.TeamCenterDashboard })));

import SupportUsPage from './pages/SupportUsPage';
import { PWAInstallPrompt } from './components/common/PWAInstallPrompt';
import { OfflineBanner } from './components/common/OfflineBanner';
import { CookieConsentBanner } from './components/common/CookieConsentBanner';
import { OrionGlobalShell } from './components/orion/OrionGlobalShell';


// Staré a anglické aliasy přesměrováváme na kanonické české cesty,
// aby nevznikaly duplicitní stránky bez přesměrování.
const PATH_ALIASES: Record<string, string> = {
  '/crisis': '/krizova-pomoc',
  '/stories': '/pribehy',
  '/advice': '/pravni-poradna',
  '/poradna': '/pravni-poradna',
  '/support': '/podpora',
  '/rights': '/prava',
  '/sponzori': '/partneri',
  '/domu': '/',
  '/gdpr': '/zasady-ochrany-osobnich-udaju',
  '/o-nas': '/o-projektu',
  '/dobrovolnici': '/dobrovolnictvi',
};

const normalizePath = (path: string): string => {
  const lower = path.toLowerCase();
  return lower.length > 1 ? lower.replace(/\/+$/, '') : lower;
};

const resolveAlias = (path: string): string => {
  const [pathname, ...rest] = path.split(/(?=[?#])/);
  const normalized = normalizePath(pathname);
  return (PATH_ALIASES[normalized] ?? normalized) + rest.join('');
};

const hasSegmentPrefix = (path: string, prefix: string): boolean =>
  path === prefix || path.startsWith(prefix + '/');

type AppView = 'public' | 'private' | 'team' | 'admin' | 'login' | 'register';

function MainApp() {
  const initialPath = resolveAlias(typeof window !== 'undefined' ? window.location.pathname : '/');
  
  const getViewFromPath = (path: string): AppView => {
    if (path === '/login') return 'login';
    if (path === '/registrace' || path === '/register') return 'register';
    if (path === '/logout') return 'public';
    if (hasSegmentPrefix(path, '/team') || hasSegmentPrefix(path, '/spolek')) return 'team';
    if (['/portal', '/muj-pripad', '/user-portal', '/dashboard', '/nastenka'].some((p) => hasSegmentPrefix(path, p))) return 'private';
    if (['/administrace', '/admin', '/ai-admin', '/experimenty'].some((p) => hasSegmentPrefix(path, p))) return 'admin';
    return 'public';
  };

  const [currentView, setCurrentView] = useState<AppView>(getViewFromPath(initialPath));
  const [currentPath, setCurrentPath] = useState<string>(initialPath);
  const [activeComplianceDoc, setActiveComplianceDoc] = useState<string | null>(null);

  useEffect(() => {
    const resolved = resolveAlias(window.location.pathname);
    if (resolved !== window.location.pathname) {
      window.history.replaceState({}, '', resolved + window.location.search + window.location.hash);
    }
    if (window.location.pathname === '/logout') {
      window.location.href = '/';
    }
    const handlePopState = () => {
      const path = resolveAlias(window.location.pathname);
      setCurrentPath(path);
      setCurrentView(getViewFromPath(path));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = (path: string) => {
    const formattedPath = resolveAlias(path.startsWith('/') ? path : '/' + path);
    window.history.pushState({}, '', formattedPath);
    setCurrentPath(formattedPath);
    setCurrentView(getViewFromPath(formattedPath));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[var(--color-background,#f8fafc)] text-[var(--color-text,#1e293b)] flex flex-col font-sans antialiased selection:bg-blue-200 selection:text-blue-900">
      <OfflineBanner />
      {/* Top Header Navigation & Layer Switcher */}
      <Header
        currentView={currentView === 'login' || currentView === 'register' ? 'public' : currentView}
        setCurrentView={(view) => handleNavigate(view === 'private' ? '/portal' : view === 'admin' ? '/administrace' : '/')}
        currentPath={currentPath}
        onNavigate={handleNavigate}
      />

      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-[1000000] focus:bg-white focus:text-blue-900 focus:px-4 focus:py-2 focus:font-bold">
        Přeskočit na hlavní obsah
      </a>
      {/* Main View Router */}
      <main id="main-content" className="flex-1">
        {currentView === 'login' && <LoginPage onNavigate={handleNavigate} />}

        {currentView === 'register' && <RegisterPage onNavigate={handleNavigate} />}

        {currentView === 'public' && (
          <PublicPortal currentPath={currentPath} onNavigate={handleNavigate} />
        )}

        <Suspense fallback={<LoadingScreen />}>
          {currentView === 'private' && (
            <UserDashboard currentPath={currentPath} onNavigate={handleNavigate} />
          )}

          {currentView === 'team' && (
            <TeamCenterDashboard onNavigate={handleNavigate} />
          )}

          {currentView === 'admin' && <AdminDashboard currentPath={currentPath} onNavigate={handleNavigate} />}
        </Suspense>
      </main>

      {/* Footer with Compliance Links */}
      <Footer onOpenComplianceDoc={(docKey) => handleNavigate(`/pravni-dokumenty?doc=${docKey}`)} onNavigate={handleNavigate} />

      {/* Beta 1.0 First-Visit Notice */}
      <BetaNoticeModal onNavigate={handleNavigate} />

      {/* Compliance Modal for versioned legal documents */}
      <ComplianceModal
        activeDocKey={activeComplianceDoc}
        onClose={() => setActiveComplianceDoc(null)}
      />
      <CookieConsentBanner />
      <PWAInstallPrompt />
      <OrionGlobalShell currentPath={currentPath} onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <TextProvider>
        <ThemeProvider>
          <ModuleProvider>
            <GlobalStartupLoader>
              <MainApp />
            </GlobalStartupLoader>
          </ModuleProvider>
        </ThemeProvider>
      </TextProvider>
    </AuthProvider>
  );
}
