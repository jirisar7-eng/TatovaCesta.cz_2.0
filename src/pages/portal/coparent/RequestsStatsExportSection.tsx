import React from 'react';
import { Send, BarChart2, Download, FileText } from 'lucide-react';
import type { CoParentState } from './useCoParent';

export const RequestsStatsExportSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, space, dashboard, newRequest, setNewRequest, handleCreateRequest, handleExportData, handleShowPrintAudit } = cp;
  return (
    <>
      {/* TAB 11: REQUESTS */}
      {activeTab === 'requests' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Send className="w-5 h-5 text-blue-900" />
            Strukturované žádosti (Změny termínů / výdaje)
          </h2>
          <form onSubmit={handleCreateRequest} className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <select
              value={newRequest.type}
              onChange={(e) => setNewRequest({ ...newRequest, type: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
            >
              <option value="SCHEDULE_CHANGE">Změna termínu péče / předání</option>
              <option value="EXPENSE_APPROVAL">Schválení mimořádného výdaje</option>
              <option value="AGREEMENT_MODIFICATION">Úprava dohody</option>
            </select>
            <textarea
              rows={3}
              placeholder="Detailní odůvodnění žádosti pro auditní záznam..."
              value={newRequest.details}
              onChange={(e) => setNewRequest({ ...newRequest, details: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <button type="submit" className="px-4 py-2 bg-blue-900 text-white rounded-xl text-xs font-bold cursor-pointer">
              Odeslat strukturovanou žádost
            </button>
          </form>

          <div className="space-y-3">
            {dashboard?.pendingRequests?.map((req: any) => (
              <div key={req.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-blue-900">{req.type}</div>
                  <p className="text-xs text-slate-700 mt-1">{req.details}</p>
                </div>
                <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-lg text-xs font-bold">{req.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 12: STATS */}
      {activeTab === 'stats' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-blue-900" />
            Statistiky & Přehledy péče
          </h2>
          <p className="text-xs text-slate-600">Statistické vyhodnocení času stráveného s dětmi a platební morálky výdajů.</p>
        </div>
      )}

      {/* TAB 13: EXPORT */}
      {activeTab === 'export' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6 text-center py-12">
          <Download className="w-12 h-12 text-blue-900 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900">Export auditních záznamů pro soud a OSPOD</h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto mt-2">
            Zobrazte nebo stáhněte kompletní neměnný auditní log zpráv, změn termínů a výdajů struktuře pro právní účely.
          </p>
          <div className="flex items-center justify-center gap-4 mt-6">
            <button
              onClick={handleShowPrintAudit}
              className="px-6 py-3 bg-blue-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-md cursor-pointer hover:bg-blue-500"
            >
              <FileText className="w-4 h-4" />
              Zobrazit a vytisknout PDF
            </button>
            <button
              onClick={handleExportData}
              className="px-6 py-3 bg-slate-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-md cursor-pointer hover:bg-slate-800"
            >
              <Download className="w-4 h-4" />
              Stáhnout JSON export
            </button>
          </div>
        </div>
      )}
    </>
  );
};
