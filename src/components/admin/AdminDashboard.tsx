import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Lock, X } from 'lucide-react';

import { AdminTabId, canAccessAdminTab, resolveAdminTabFromUrl } from '../../config/adminNavigation';
import { AdminHeader } from './layout/AdminHeader';
import { AdminSidebar } from './layout/AdminSidebar';
import { TeamCenterSlot } from './layout/TeamCenterSlot';

import { TextManager } from './TextManager';
import { ModuleManager } from './ModuleManager';
import { AppearanceManager, AuditManager } from './MergedManagers';
import { CmsManager } from './CmsManager';
import { UserManager } from './UserManager';
import { ComplianceManager } from './ComplianceManager';
import { SettingsManager } from './SettingsManager';
import { GitHubPublisher } from './GitHubPublisher';
import { MailcowManager } from './MailcowManager';
import AdminPagesList from '../../pages/admin/AdminPagesList';
import AdminPageBuilder from '../../pages/admin/AdminPageBuilder';
import { DnsManagementPage } from '../../pages/admin/DnsManagementPage';
import { PartnerManager } from './PartnerManager';
import { TemplateManager } from './TemplateManager';
import { CustomModuleManager } from './CustomModuleManager';
import { SubjektManager } from './SubjektManager';
import { ContactModerationManager } from './ContactModerationManager';
import { CockpitManagement } from './CockpitManagement';
import { SecretVaultManager } from './SecretVaultManager';
import { TestRunnerCard } from './TestRunnerCard';
import { AdminOverview } from './AdminOverview';
import { QADashboard } from './qa/QADashboard';
import { AiContextManager } from './AiContextManager';
import { EsbirkaAdminPanel } from './EsbirkaAdminPanel';
import { StateAdminManager } from './StateAdminManager';
import { ExternalLegalPanel } from './ExternalLegalPanel';
import { AnalyticsManager } from './AnalyticsManager';
import { ContentProjectCenter } from './ContentProjectCenter';
import { UnifiedOperationsCenter } from './operations/UnifiedOperationsCenter';
import { AiTelemetryCard } from './audit/AiTelemetryCard';
import { AiModelControlCenter } from './ai/AiModelControlCenter';
import { OrionTraceCenterPage } from './orion/OrionTraceCenterPage';
import { ExperimentalLabPage } from '../experimental/ExperimentalLabPage';
import { ExperimentDetailView } from '../experimental/views/ExperimentDetailView';

interface AdminDashboardProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentPath, onNavigate }) => {
  const { currentUser, hasRole } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTabId>(() => resolveAdminTabFromUrl(currentPath));
  const [mailcowInitName, setMailcowInitName] = useState('');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isExperimentalApproved, setIsExperimentalApproved] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'SUPER_ADMIN_OWNER') {
      setIsExperimentalApproved(true);
      return;
    }
    fetch('/api/admin/experimental/approved-users')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          const approved = data.data.includes(currentUser.email);
          setIsExperimentalApproved(approved);
        }
      })
      .catch((err) => console.error('Failed to fetch experimental approval:', err));
  }, [currentUser]);

  useEffect(() => {
    setActiveTab(resolveAdminTabFromUrl(currentPath));
  }, [currentPath]);

  const handleSelectTab = (tabId: AdminTabId, path?: string) => {
    setActiveTab(tabId);
    if (path) {
      if (onNavigate) {
        onNavigate(path);
      } else {
        window.history.pushState({}, '', path);
        window.dispatchEvent(new Event('popstate'));
      }
    }
  };

  if (!currentUser) {
    return (
      <div className="py-20 max-w-md mx-auto text-center px-4">
        <div className="w-16 h-16 bg-slate-100 text-slate-500 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-slate-200">
          <Lock className="w-8 h-8 text-blue-900" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Přihlášení vyžadováno</h2>
        <p className="text-xs text-slate-600 mb-6">
          Do administrace mají přístup pouze přihlášení uživatelé s rolí ADMIN nebo SUPER_ADMIN.
        </p>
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
          Přihlásit se do administrace
        </button>
      </div>
    );
  }

  // Check role authorization for admin area
  const isAuthorized =
    hasRole('ADMIN') ||
    currentUser.role === 'SUPER_ADMIN_OWNER' ||
    currentUser.role === 'SUPER_ADMIN' ||
    currentUser.role === 'SYSTEM_ADMIN' ||
    currentUser.role === 'CONTENT_MANAGER' ||
    currentUser.role === 'LEGAL_EDITOR' ||
    currentUser.role === 'MODERATOR';

  if (!isAuthorized) {
    return (
      <div className="py-20 max-w-md mx-auto text-center px-4">
        <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-rose-200 shadow-xs">
          <Lock className="w-8 h-8" />
        </div>
        <div className="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-black uppercase mb-3">
          403 Access Denied
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Přístup odepřen (RBAC 403)</h2>
        <p className="text-xs text-slate-600 mb-6">
          Do administrátorské sekce mají přístup pouze oprávnění správci. Vaše aktuální role je:{' '}
          <strong className="text-slate-900 uppercase">{currentUser.role}</strong>.
        </p>
        <button
          onClick={() => {
            if (onNavigate) onNavigate('/portal');
            else {
              window.history.pushState({}, '', '/portal');
              window.dispatchEvent(new Event('popstate'));
            }
          }}
          className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-800 font-bold text-xs hover:bg-slate-100 transition-all cursor-pointer"
        >
          Zpět do uživatelského portálu
        </button>
      </div>
    );
  }

  // Záložka z URL nesmí obejít viditelnost menu podle role
  // (např. ?tab=trezor nebo ?tab=qa pro CONTENT_MANAGER).
  if (!canAccessAdminTab(currentUser.role, activeTab, isExperimentalApproved)) {
    return (
      <div className="py-20 max-w-md mx-auto text-center px-4">
        <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-rose-200">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Tato oblast není pro vaši roli dostupná</h2>
        <p className="text-xs text-slate-600 mb-6">
          Vaše role <strong className="text-slate-900 uppercase">{currentUser.role}</strong> nemá
          přístup k vybrané oblasti administrace. V přehledu uvidíte jen oblasti, na které máte oprávnění.
        </p>
        <button
          onClick={() => handleSelectTab('overview', '/administrace')}
          className="px-5 py-2.5 rounded-xl bg-blue-900 text-white font-bold text-xs hover:bg-blue-800 transition-all cursor-pointer"
        >
          Zpět na přehled administrace
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Admin Header with Breadcrumbs & Host Info */}
      <AdminHeader
        activeTab={activeTab}
        onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
        onNavigate={onNavigate}
      />

      {/* Mobile Drawer (Slide-over) */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileSidebarOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="fixed inset-y-0 left-0 max-w-xs w-full bg-white shadow-2xl z-50 flex flex-col p-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-2">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Navigace Administrace
              </span>
              <button
                onClick={() => setIsMobileSidebarOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <AdminSidebar
                activeTab={activeTab}
                onSelectTab={handleSelectTab}
                onCloseMobile={() => setIsMobileSidebarOpen(false)}
                isExperimentalApproved={isExperimentalApproved}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Admin Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Desktop Sidebar (Left Column) */}
        <div className="hidden lg:block lg:col-span-1 sticky top-6">
          <AdminSidebar
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            isExperimentalApproved={isExperimentalApproved}
          />
        </div>

        {/* Content Area (Right Column) */}
        <div className="lg:col-span-3 min-w-0">
          {activeTab === 'overview' && (
            <AdminOverview
              isExperimentalApproved={isExperimentalApproved}
              onSelectTab={handleSelectTab}
            />
          )}

          {/* 📝 Obsah & CMS */}
          {activeTab === 'project-control' && <ContentProjectCenter onNavigate={onNavigate} />}
          {activeTab === 'pages' && <AdminPagesList onNavigate={onNavigate} />}
          {activeTab === 'templates' && <TemplateManager onNavigate={onNavigate} />}
          {activeTab === 'page-builder' && <AdminPageBuilder onNavigate={onNavigate} />}
          {activeTab === 'texts' && <TextManager />}
          {(activeTab === 'theme' || activeTab === 'branding') && <AppearanceManager initial={activeTab} />}
                    {activeTab === 'custom-modules' && <CustomModuleManager />}
          {activeTab === 'cms' && <CmsManager onNavigate={onNavigate} />}

          {/* 👥 Uživatelé & Přístupy */}
          {activeTab === 'users' && (
            <UserManager
              onCreateMailbox={(name) => {
                setMailcowInitName(name);
                handleSelectTab('mailcow');
              }}
            />
          )}

          {/* ⚖️ Právo & Státní data */}
          {activeTab === 'esbirka' && <EsbirkaAdminPanel />}
          {activeTab === 'state-admin' && (<><StateAdminManager /><ExternalLegalPanel /></>)}
          {activeTab === 'subjekty' && <SubjektManager />}
          {activeTab === 'schvalovani-kontaktu' && <ContactModerationManager />}

          {/* 🤖 AI & Automatizace */}
          {activeTab === 'operations-overview' && <UnifiedOperationsCenter onNavigate={onNavigate} />}
          {(activeTab === 'qa' || activeTab === 'copilot') && <QADashboard currentPath={currentPath} onNavigate={onNavigate} />}
          {activeTab === 'orion' && <OrionTraceCenterPage onNavigate={onNavigate} />}
          {activeTab === 'experimenty' && (() => {
            const m = (currentPath || '').match(/^\/experimenty\/([a-z0-9-]+)/);
            return m ? (
              <ExperimentDetailView featureId={m[1]} onNavigate={onNavigate} />
            ) : (
              <ExperimentalLabPage onNavigate={onNavigate} />
            );
          })()}
          {activeTab === 'ai-context' && <AiContextManager />}
          {activeTab === 'tests' && <TestRunnerCard />}
          {activeTab === 'ai-control-center' && <AiModelControlCenter currentPath={currentPath} onNavigate={onNavigate} />}
          {activeTab === 'ai-telemetry' && <AiTelemetryCard onNavigate={onNavigate} />}

          {/* 📈 Analytika & Audit */}
          {activeTab === 'analytics' && <AnalyticsManager />}
          {(activeTab === 'audit' || activeTab === 'audits') && <AuditManager initial={activeTab} />}
                    {activeTab === 'compliance' && <ComplianceManager />}
          {activeTab === 'sponsors' && <PartnerManager />}

          {/* ⚙️ Systém & DevSecOps */}
          {activeTab === 'settings' && <SettingsManager />}
          {activeTab === 'modules' && <ModuleManager onNavigate={onNavigate} />}
          {activeTab === 'mailcow' && <MailcowManager initialName={mailcowInitName} />}
          {activeTab === 'dns' && <DnsManagementPage />}
          {activeTab === 'vps' && <CockpitManagement />}
          {activeTab === 'github' && <GitHubPublisher />}
          {activeTab === 'trezor' && <SecretVaultManager />}

          {/* 🏛️ Team Center Slot */}
          {activeTab === 'team-center' && <TeamCenterSlot />}
        </div>
      </div>
    </div>
  );
};
