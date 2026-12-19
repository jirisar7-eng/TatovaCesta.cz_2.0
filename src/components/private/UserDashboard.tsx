import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserOverviewView } from './UserOverviewView';
import { UserProfileView } from './UserProfileView';
import { PrivateMessagesView } from './PrivateMessagesView';
import { UserDocumentsView } from './UserDocumentsView';
import { UserSupportTicketingView } from './UserSupportTicketingView';
import { MyCasePage } from '../../pages/MyCasePage';
import { CoParentPage } from '../../pages/portal/CoParentPage';
import { CareHubPage } from '../../pages/CareHubPage';
import { Lock } from 'lucide-react';

interface UserDashboardProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({ currentPath = '/portal', onNavigate }) => {
  const { currentUser, logout, switchUser } = useAuth();

  if (!currentUser) {
    return (
      <div className="py-20 max-w-xl mx-auto text-center px-4">
        <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-slate-200 shadow-xs">
          <Lock className="w-8 h-8 text-blue-900" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Přístup do soukromé zóny</h2>
        <p className="text-sm text-slate-600 mb-6">Pro vstup do uživatelského portálu se prosím přihlaste.</p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => {
              if (onNavigate) onNavigate('/login');
              else {
                window.history.pushState({}, '', '/login');
                window.dispatchEvent(new Event('popstate'));
              }
            }}
            className="px-6 py-3 rounded-xl bg-blue-900 text-white font-bold text-sm hover:bg-blue-800 transition-all shadow-md cursor-pointer"
          >
            Přihlásit se
          </button>
          <button
            onClick={() => {
              if (onNavigate) onNavigate('/registrace');
              else {
                window.history.pushState({}, '', '/registrace');
                window.dispatchEvent(new Event('popstate'));
              }
            }}
            className="px-6 py-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-100 transition-all cursor-pointer"
          >
            Vytvořit účet
          </button>
        </div>
      </div>
    );
  }

  // 1. Samostatná stránka soukromých zpráv -> /portal/zpravy.
  // Zprávy jsou oddělené od Můj profil a správa účtu: žádná hlavička
  // profilu ani záložky účtu, jen schránka zpráv. Starý odkaz
  // /portal/profil?tab=messages vede sem taky a URL se srovná.
  const legacyMessagesTab =
    currentPath.includes('tab=messages') ||
    (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab') === 'messages');
  if (currentPath.includes('/portal/zpravy') || legacyMessagesTab) {
    if (legacyMessagesTab && typeof window !== 'undefined' && !window.location.pathname.includes('/portal/zpravy')) {
      window.history.replaceState({}, '', '/portal/zpravy');
    }
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PrivateMessagesView />
      </div>
    );
  }

  // 1.1 Vyhrazená stránka VÝHRADNĚ pro správu účtu (Můj profil) -> /portal/profil
  const isProfileRoute = currentPath.includes('/portal/profil') || currentPath.includes('/portal/nastaveni') || currentPath.includes('/portal/zabezpeceni');
  if (isProfileRoute) {
    const navigate = (path: string) => {
      if (onNavigate) onNavigate(path);
      else {
        window.history.pushState({}, '', path);
        window.dispatchEvent(new Event('popstate'));
      }
    };
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <UserProfileView
          user={currentUser}
          onProfileUpdated={(u) => switchUser(u)}
          onOpenCase={() => navigate('/muj-pripad')}
          onLogout={logout}
        />
      </div>
    );
  }

  // 1.5 Samostatná uživatelská sekce Péče o dítě (/portal/pece, /portal/pece/plany/:id, /portal/pece/kalendar, /portal/pece/simulator, /portal/pece/porovnani, atd.)
  if (currentPath.startsWith('/portal/pece')) {
    return (
      <CareHubPage
        onNavigate={
          onNavigate ||
          ((p) => {
            window.history.pushState({}, '', p);
            window.dispatchEvent(new Event('popstate'));
          })
        }
        currentPath={currentPath}
      />
    );
  }

  // 2. Pomocné podstránky portálu
  if (currentPath.includes('/portal/coparent')) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <CoParentPage onNavigate={onNavigate} />
      </div>
    );
  }

  if (currentPath.includes('/portal/dokumenty')) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <UserDocumentsView user={currentUser} />
      </div>
    );
  }
  if (currentPath.includes("/portal/podpora") || currentPath.includes("/portal/tikety")) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <UserSupportTicketingView user={currentUser} />
      </div>
    );
  }


  if (currentPath.includes('/portal/prehled')) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <UserOverviewView user={currentUser} />
      </div>
    );
  }

  // 3. VÝHRADNĚ pro Osobní spis otce / Můj případ (/portal, /muj-pripad, /portal/pripad)
  // Obsahuje záložky: Přehled spisu, Děti ve spisu, Kalendář péče, Trezor dokumentů, Deník, Soud & OSPOD, Úkoly, Katalog důkazů a Časová osa
  return <MyCasePage onNavigate={onNavigate} />;
};
