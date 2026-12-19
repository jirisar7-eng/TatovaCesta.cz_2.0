import React from 'react';
import { Send, BarChart2, Download, FileText, Check, X } from 'lucide-react';
import type { CoParentState } from './useCoParent';

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Čeká na rozhodnutí',
  APPROVED: 'Schváleno',
  REJECTED: 'Zamítnuto',
};

const TYPE_LABEL: Record<string, string> = {
  SCHEDULE_CHANGE: 'Změna termínu péče / předání',
  EXPENSE_APPROVAL: 'Schválení mimořádného výdaje',
  AGREEMENT_MODIFICATION: 'Úprava dohody',
  OTHER: 'Jiná žádost',
};

export const RequestsStatsExportSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const {
    activeTab, dashboard, newRequest, setNewRequest, handleCreateRequest,
    handleRequestStatus, handleExportData, handleShowPrintAudit,
  } = cp;
  const requests = dashboard?.requests || [];
  const expenses = dashboard?.expenses || [];
  const sumBy = (status: string) =>
    expenses.filter((e: any) => e.status === status)
      .reduce((sum: number, e: any) => sum + (Number(e.amount) || 0), 0);

  return (
    <>
      {activeTab === 'requests' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Send className="w-5 h-5 text-blue-900" />
            Strukturované žádosti (změny termínů / výdaje)
          </h2>
          <p className="text-xs text-slate-600">
            O žádosti rozhoduje druhý člen prostoru; vlastní žádost si schválit nemůžete.
          </p>
          <form onSubmit={handleCreateRequest} className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <select
              value={newRequest.type}
              onChange={(e) => setNewRequest({ ...newRequest, type: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
            >
              <option value="SCHEDULE_CHANGE">Změna termínu péče / předání</option>
              <option value="EXPENSE_APPROVAL">Schválení mimořádného výdaje</option>
              <option value="AGREEMENT_MODIFICATION">Úprava dohody</option>
              <option value="OTHER">Jiná žádost</option>
            </select>
            <textarea
              rows={3}
              placeholder="Detailní odůvodnění žádosti..."
              value={newRequest.details}
              onChange={(e) => setNewRequest({ ...newRequest, details: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
              required
            />
            <button type="submit" className="px-4 py-2 bg-blue-900 text-white rounded-xl text-xs font-bold cursor-pointer">
              Odeslat strukturovanou žádost
            </button>
          </form>

          <div className="space-y-3">
            {requests.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
                Zatím tu nejsou žádné žádosti.
              </div>
            )}
            {requests.map((req: any) => (
              <div key={req.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-blue-900">{TYPE_LABEL[req.type] || req.type}</div>
                  <p className="text-xs text-slate-700 mt-1 whitespace-pre-wrap">{req.details}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{new Date(req.createdAt).toLocaleString('cs-CZ')}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    req.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800'
                    : req.status === 'REJECTED' ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
                  }`}>
                    {STATUS_LABEL[req.status] || req.status}
                  </span>
                  {req.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => handleRequestStatus(req.id, 'APPROVED')}
                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Schválit
                      </button>
                      <button
                        onClick={() => handleRequestStatus(req.id, 'REJECTED')}
                        className="px-3 py-1.5 bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Zamítnout
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'stats' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-blue-900" />
            Přehled záznamů prostoru
          </h2>
          <p className="text-xs text-slate-600">
            Počty a součty spočítané jen ze záznamů uložených v tomto prostoru.
            Nejde o hodnocení péče ani platební morálky.
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Děti v prostoru', value: dashboard?.children?.length ?? 0 },
              { label: 'Členové prostoru', value: dashboard?.members?.length ?? 0 },
              { label: 'Události v kalendáři', value: dashboard?.events?.length ?? 0 },
              { label: 'Záznamy předání v prostoru', value: dashboard?.handovers?.length ?? 0 },
              { label: 'Dohody', value: dashboard?.agreements?.length ?? 0 },
              { label: 'Zprávy (posledních 50)', value: dashboard?.recentMessages?.length ?? 0 },
              { label: 'Žádosti celkem', value: requests.length },
              { label: 'Žádosti čekající', value: dashboard?.pendingRequests?.length ?? 0 },
              { label: 'Výdaje čekající (součet)', value: `${sumBy('PENDING').toLocaleString('cs-CZ')} CZK` },
              { label: 'Výdaje schválené (součet)', value: `${sumBy('APPROVED').toLocaleString('cs-CZ')} CZK` },
              { label: 'Výdaje zamítnuté (součet)', value: `${sumBy('REJECTED').toLocaleString('cs-CZ')} CZK` },
              { label: 'Dokumenty v prostoru', value: dashboard?.documents?.length ?? 0 },
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-lg font-extrabold text-slate-900">{item.value}</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-1">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'export' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6 text-center py-12">
          <Download className="w-12 h-12 text-blue-900 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900">Export záznamů prostoru</h2>
          <p className="text-xs text-slate-600 max-w-lg mx-auto mt-2">
            Stáhněte si JSON se záznamy tohoto prostoru (členové, děti, události, předání,
            zprávy, dohody, výdaje, žádosti a auditní log) nebo si je zobrazte v náhledu pro tisk.
            Export obsahuje SHA-256 kontrolní součet svého obsahu, podle kterého poznáte,
            jestli se stažený soubor později změnil. Není to úřední dokument, elektronický podpis
            ani důkaz, že záznamy na serveru nikdy nešly upravit. Soubor obsahuje osobní údaje
            (jména a e-maily členů, děti, zprávy a částky výdajů) — chraňte ho jako osobní
            dokument. Maskují se jen staré detaily auditního logu, ne celý export.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
            <button
              onClick={handleShowPrintAudit}
              className="px-6 py-3 bg-blue-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-md cursor-pointer hover:bg-blue-500"
            >
              <FileText className="w-4 h-4" />
              Zobrazit náhled pro tisk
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
