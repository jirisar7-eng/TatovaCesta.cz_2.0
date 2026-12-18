import React from 'react';
import {
  ShieldCheck,
  Search,
  AlertTriangle,
  RefreshCw,
  History,
} from 'lucide-react';
import type { AnalyticsState } from './useAnalyticsManager';

export const AnalyticsUserHistoryTab: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, searchUserId, setSearchUserId, userHistoryData, userHistoryLoading, userHistoryError, handleSearchUserHistory } = analytics;
  return (
    <>
      {/* TAB 7: USER TIMELINE & INDIVIDUAL HISTORY */}
      {activeTab === 'user_history' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-amber-700 uppercase tracking-wider bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Audited Administrative Feature (RBAC Restricted)
              </span>
            </div>
            <h3 className="text-lg font-black text-slate-900">Časová osa konkrétního uživatele</h3>
            <p className="text-xs text-slate-500 mt-1">
              Umožňuje administrátorovi prověřit anonymizovanou časovou osu relací registrovaného uživatele. Každý dotaz
              je povinně zaznamenán do auditního logu.
            </p>

            {/* Search Input */}
            <form onSubmit={handleSearchUserHistory} className="mt-4 flex gap-2">
              <input
                type="text"
                placeholder="Zadejte ID registrovaného uživatele (např. usr-12345)..."
                value={searchUserId}
                onChange={(e) => setSearchUserId(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-300 rounded-2xl px-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-900"
              />
              <button
                type="submit"
                disabled={userHistoryLoading}
                className="px-5 py-2.5 rounded-2xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs transition-colors flex items-center gap-2"
              >
                {userHistoryLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Zobrazit historii
              </button>
            </form>
          </div>

          {userHistoryError && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              {userHistoryError}
            </div>
          )}

          {userHistoryData && (
            <div className="space-y-6">
              {/* User Summary Card */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <span className="text-2xs font-bold text-slate-400 uppercase">Uživatel</span>
                  <p className="text-sm font-black text-slate-900 mt-0.5">{userHistoryData.userId}</p>
                </div>
                <div>
                  <span className="text-2xs font-bold text-slate-400 uppercase">Celkem relací</span>
                  <p className="text-lg font-black text-slate-900 mt-0.5">{userHistoryData.totalSessions}</p>
                </div>
                <div>
                  <span className="text-2xs font-bold text-slate-400 uppercase">Celkem událostí</span>
                  <p className="text-lg font-black text-slate-900 mt-0.5">{userHistoryData.totalEvents}</p>
                </div>
                <div>
                  <span className="text-2xs font-bold text-slate-400 uppercase">První / Poslední návštěva</span>
                  <p className="text-xs font-bold text-slate-700 mt-0.5">
                    {new Date(userHistoryData.firstSeenAt).toLocaleDateString('cs-CZ')} -{' '}
                    {new Date(userHistoryData.lastSeenAt).toLocaleDateString('cs-CZ')}
                  </p>
                </div>
              </div>

              {/* Timeline list */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
                <h4 className="text-sm font-black text-slate-900 mb-4 flex items-center gap-2">
                  <History className="w-4 h-4 text-blue-900" />
                  Časová osa událostí (Chronologicky od nejnovějších)
                </h4>
                <div className="space-y-3">
                  {userHistoryData.timeline.map((item, idx) => (
                    <div key={idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-900">{item.safeDescription}</span>
                          <span className="text-2xs px-2 py-0.5 bg-blue-100 text-blue-900 font-bold rounded-md">
                            {item.eventType}
                          </span>
                        </div>
                        <code className="text-2xs text-slate-500">{item.route}</code>
                      </div>
                      <span className="text-2xs text-slate-400 font-medium whitespace-nowrap">
                        {new Date(item.timestamp).toLocaleString('cs-CZ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
