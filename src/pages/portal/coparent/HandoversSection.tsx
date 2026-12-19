import React from 'react';
import { Repeat, AlertTriangle, ShieldAlert, MapPin, Plus, X } from 'lucide-react';
import type { CoParentState } from './useCoParent';

interface HandoversSectionProps {
  cp: CoParentState;
  onNavigate?: (path: string) => void;
}

export const HandoversSection: React.FC<HandoversSectionProps> = ({ cp, onNavigate }) => {
  const { activeTab, space, dashboard, newHandover, setNewHandover, handoverLogs, handleCreateHandoverLog, handleDeleteHandoverLog } = cp;
  return (
    <>
      {/* TAB 6: HANDOVERS (DENÍK PŘEDÁVÁNÍ) */}
      {activeTab === 'handovers' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Repeat className="w-5 h-5 text-blue-900" />
              Deník předávání dítěte
            </h2>
          </div>

          {/* Emergency Crisis Callout Banner */}
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <div className="text-sm font-bold text-amber-950">Potřebujete okamžitou pomoc s problémem při předání?</div>
                <div className="text-sm text-amber-800">Právní tipy, krizové kontakty a doporučené postupy při neshodách u předávání dítěte.</div>
              </div>
            </div>
            <button
              onClick={() => onNavigate?.('/krizova-pomoc')}
              className="min-h-[44px] px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Krizová pomoc
            </button>
          </div>

          {/* New Handover Log Form */}
          <form onSubmit={handleCreateHandoverLog} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-blue-900" />
              Zaznamenat průběh předání dítěte (uvidí oba rodiče)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Datum</label>
                <input
                  type="date"
                  value={newHandover.date}
                  onChange={(e) => setNewHandover({ ...newHandover, date: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Čas</label>
                <input
                  type="time"
                  value={newHandover.time}
                  onChange={(e) => setNewHandover({ ...newHandover, time: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Místo předání</label>
                <input
                  type="text"
                  placeholder="Např. Před školou, Bydliště matky"
                  value={newHandover.location}
                  onChange={(e) => setNewHandover({ ...newHandover, location: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Stav předání</label>
                <select
                  value={newHandover.status}
                  onChange={(e) => setNewHandover({ ...newHandover, status: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white font-medium"
                >
                  <option value="COMPLETED_OK">🟢 Proběhlo bez výhrad</option>
                  <option value="DELAYED">🟡 Zpoždění (více než 15 min)</option>
                  <option value="CANCELLED_OR_FAILED">🔴 Neproběhlo / Odmítnuto</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Stručná věcná poznámka</label>
              <input
                type="text"
                placeholder="Věcný popis průběhu předání (např. Dítě předáno v pořádku včetně aktovky)"
                value={newHandover.note}
                onChange={(e) => setNewHandover({ ...newHandover, note: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Uložit záznam předání
              </button>
            </div>
          </form>

          {/* History List */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Historie záznamů předávání</h3>
            {handoverLogs.length === 0 && (dashboard?.handovers?.length || 0) === 0 && (
              <div className="p-8 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
                Zatím nebyly zaznamenány žádné události předávání.
              </div>
            )}

            {handoverLogs.map((log: any) => (
              <div key={log.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-blue-900">
                      {new Date(log.date || log.createdAt).toLocaleDateString('cs-CZ')} {new Date(log.date || log.createdAt).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-sm font-bold ${
                      log.title?.includes('Proběhlo') || log.description?.includes('COMPLETED_OK') ? 'bg-emerald-100 text-emerald-800' :
                      log.title?.includes('Zpoždění') || log.description?.includes('DELAYED') ? 'bg-amber-100 text-amber-800' :
                      'bg-rose-100 text-rose-800'
                    }`}>
                      {log.title || 'Záznam předání'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {log.description?.split('\n')[1] || log.location || 'Předávací místo'}
                  </p>
                  {log.description && (
                    <p className="text-sm text-slate-600 bg-white p-2 rounded-xl border border-slate-200 mt-2 whitespace-pre-wrap">
                      {log.description}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteHandoverLog(log.id)}
                  title="Odstranit záznam"
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}

            {(dashboard?.handovers?.length || 0) > 0 && (
              <>
                <h4 className="text-sm font-bold text-slate-700 pt-2">Sdílené záznamy prostoru (vidí oba rodiče)</h4>
                <p className="text-sm text-slate-600">
                  Naplánovaná předání z rozvrhu rozsudku/dohody jsou nahoře od nejbližšího.
                  Termín, který už uplynul a nikdo ho nepotvrdil, je označený jako uplynulý — ne jako naplánovaný.
                </p>
              </>
            )}
            {[...(dashboard?.handovers || [])]
              .sort((a: any, b: any) => {
                const nowMs = Date.now();
                const aFuture = a.status === 'SCHEDULED' && new Date(a.scheduledAt).getTime() >= nowMs;
                const bFuture = b.status === 'SCHEDULED' && new Date(b.scheduledAt).getTime() >= nowMs;
                if (aFuture !== bFuture) return aFuture ? -1 : 1;
                return aFuture
                  ? new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
                  : new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime();
              })
              .map((handover: any) => (
              <div key={handover.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-sm font-bold text-blue-900">{new Date(handover.scheduledAt).toLocaleString('cs-CZ')}</div>
                  <p className="text-sm text-slate-700 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {handover.location || 'Nezadáno'}
                  </p>
                  {handover.notes && <p className="text-sm text-slate-600">{handover.notes}</p>}
                </div>
                <span className="px-3 py-1 bg-blue-100 text-blue-900 rounded-lg text-sm font-bold shrink-0">
                  {handover.status === 'SCHEDULED' && new Date(handover.scheduledAt) < new Date()
                    ? 'Termín uplynul (nepotvrzeno)'
                    : { SCHEDULED: 'Naplánováno', COMPLETED: 'Proběhlo', DELAYED: 'Zpoždění', CANCELLED: 'Neproběhlo', DISPUTED: 'Sporné' }[handover.status as string] || handover.status}
                </span>
              </div>
            ))}
            {handoverLogs.length > 0 && (
              <h4 className="text-sm font-bold text-slate-700 pt-2">Starší osobní záznamy (vidíte jen vy)</h4>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 text-sm text-blue-900/80">
            <strong>Informační upozornění:</strong> Záznamy v Deníku předávání slouží k objektivní časové evidenci a organizaci. Mají věcný a nekonfliktní charakter pro případné doložení plnění rodičovské dohody.
          </div>
        </div>
      )}
    </>
  );
};
