import React, { useState, useEffect, Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TextProvider } from './context/TextContext';
import { ThemeProvider } from './context/ThemeContext';
import { ModuleProvider } from './context/ModuleContext';
import { GlobalStartupLoader } from './components/common/GlobalStartupLoader';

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

const resolveAlias = (path: string): string => PATH_ALIASES[path] ?? path;

type AppView = 'public' | 'private' | 'team' | 'admin' | 'login' | 'register';

function MainApp() {
  const initialPath = resolveAlias(typeof window !== 'undefined' ? window.location.pathname : '/');
  
  const getViewFromPath = (path: string): AppView => {
    if (path === '/login') return 'login';
    if (path === '/registrace' || path === '/register') return 'register';
    if (path === '/logout') return 'public';
    if (path.startsWith('/team') || path.startsWith('/spolek')) return 'team';
    if (path.startsWith('/portal') || path.startsWith('/muj-pripad') || path.startsWith('/user-portal') || path.startsWith('/dashboard') || path.startsWith('/nastenka')) return 'private';
    if (path.startsWith('/administrace') || path.startsWith('/admin') || path.startsWith('/experimenty')) return 'admin';
    return 'public';
  };

  const [currentView, setCurrentView] = useState<AppView>(getViewFromPath(initialPath));
  const [currentPath, setCurrentPath] = useState<string>(initialPath);
  const [activeComplianceDoc, setActiveComplianceDoc] = useState<string | null>(null);

  useEffect(() => {
    if (PATH_ALIASES[window.location.pathname]) {
      window.history.replaceState({}, '', PATH_ALIASES[window.location.pathname]);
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

        <Suspense fallback={<div className="p-10 text-center text-slate-500">Načítám…</div>}>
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
