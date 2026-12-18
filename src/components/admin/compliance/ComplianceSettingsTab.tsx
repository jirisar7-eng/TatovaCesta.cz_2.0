import React from 'react';
import type { ComplianceState } from './useComplianceManager';

export const ComplianceSettingsTab: React.FC<{ c: ComplianceState }> = ({ c }) => {
  const { activeTab, complianceSettings, setComplianceSettings } = c;
  return (
    <>
      {/* TAB 4: NASTAVENÍ */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Právní nastavení & Compliance pravidla</h3>
            <p className="text-xs text-slate-500">Konfigurace systémových mechanismů pro udělování souhlasů</p>
          </div>

          <div className="space-y-4 max-w-2xl">
            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/50">
              <div>
                <span className="text-xs font-bold text-slate-800 block">Vyžadovat souhlas při registraci</span>
                <span className="text-[11px] text-slate-500">
                  Uživatel musí při vytváření účtu výslovně potvrdit Podmínky užívání a GDPR.
                </span>
              </div>
              <input
                type="checkbox"
                checked={complianceSettings.requireConsentOnRegister}
                onChange={(e) =>
                  setComplianceSettings({ ...complianceSettings, requireConsentOnRegister: e.target.checked })
                }
                className="w-4 h-4 text-blue-900 rounded border-slate-300 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/50">
              <div>
                <span className="text-xs font-bold text-slate-800 block">Aktivovat Cookie lištu na veřejném webu</span>
                <span className="text-[11px] text-slate-500">Zobrazovat oznámení o používání technických cookies.</span>
              </div>
              <input
                type="checkbox"
                checked={complianceSettings.showCookieBanner}
                onChange={(e) =>
                  setComplianceSettings({ ...complianceSettings, showCookieBanner: e.target.checked })
                }
                className="w-4 h-4 text-blue-900 rounded border-slate-300 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/50">
              <div>
                <span className="text-xs font-bold text-slate-800 block">Automatická archivace předchozích verzí</span>
                <span className="text-[11px] text-slate-500">
                  Při publikaci nové verze dokumentu automaticky převést starší publikovanou verzi na ARCHIVED.
                </span>
              </div>
              <input
                type="checkbox"
                checked={complianceSettings.autoArchivePreviousVersions}
                onChange={(e) =>
                  setComplianceSettings({ ...complianceSettings, autoArchivePreviousVersions: e.target.checked })
                }
                className="w-4 h-4 text-blue-900 rounded border-slate-300 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
