import React from 'react';
import {
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Unlock,
  Clock,
  Info,
  Gauge,
  Sparkles,
} from 'lucide-react';
import type { EsbirkaAdminPanelState } from './useEsbirkaAdminPanel';

export const EsbirkaStatusSection: React.FC<{ esbirka: EsbirkaAdminPanelState }> = ({ esbirka }) => {
  const {
    schedulerStatus,
    selectedLawCode,
    loadingStatus,
    syncing,
    syncSuccess,
    syncError,
    activeSubTab,
    manualActCode,
    setManualActCode,
    customCislo,
    setCustomCislo,
    customRok,
    setCustomRok,
    useCustomAct,
    setUseCustomAct,
    handleManualSync,
  } = esbirka;
  return (
    <>
      {/* 1. STATUS & PLANNER */}
      {activeSubTab === 'status' && !selectedLawCode && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Scheduler status card */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-500" /> Stav automatizovaného plánovače (Cron)
                </h3>
                {loadingStatus ? (
                  <span className="text-xs text-slate-400">Načítání...</span>
                ) : schedulerStatus?.isRunning ? (
                  <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1">Aktivní</span>
                ) : (
                  <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-600 border border-slate-200">Neaktivní</span>
                )}
              </div>

              {!loadingStatus && schedulerStatus?.disabledReason && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{schedulerStatus.disabledReason} Poslední kontrola níže vychází z uloženého auditního záznamu synchronizací.</span>
                </div>
              )}

              {loadingStatus ? (
                <div className="space-y-4 animate-pulse">
                  <div className="h-4 bg-slate-100 rounded-md w-2/3"></div>
                  <div className="h-4 bg-slate-100 rounded-md w-1/2"></div>
                  <div className="h-4 bg-slate-100 rounded-md w-3/4"></div>
                </div>
              ) : schedulerStatus ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-slate-600">
                  <div className="space-y-3">
                    <p className="flex justify-between border-b border-slate-50 pb-2">
                      <span className="font-semibold text-slate-500">Inicializace systému:</span>
                      <span className="font-bold text-slate-800">{schedulerStatus.isInitialized ? 'ANO' : 'NE'}</span>
                    </p>
                    <p className="flex justify-between border-b border-slate-50 pb-2">
                      <span className="font-semibold text-slate-500">Cron perioda (UTC):</span>
                      <span className="font-mono bg-slate-50 px-2 py-0.5 rounded border border-slate-100 text-slate-800">{schedulerStatus.cronExpression}</span>
                    </p>
                    <p className="flex justify-between border-b border-slate-50 pb-2">
                      <span className="font-semibold text-slate-500">Naplánované hodiny (UTC):</span>
                      <span className="font-bold text-slate-800">{schedulerStatus.nextScheduledHoursUtc.join(', ')}</span>
                    </p>
                  </div>
                  <div className="space-y-3">
                    <p className="flex justify-between border-b border-slate-50 pb-2">
                      <span className="font-semibold text-slate-500">Poslední kontrola (UTC):</span>
                      <span className="font-bold text-slate-800">
                        {schedulerStatus.lastRunAt ? new Date(schedulerStatus.lastRunAt).toLocaleString('cs-CZ', { timeZone: 'UTC' }) : 'Nikdy'}
                      </span>
                    </p>
                    <p className="flex justify-between border-b border-slate-50 pb-2">
                      <span className="font-semibold text-slate-500">Poslední výsledek:</span>
                      <span>
                        {schedulerStatus.lastRunResult ? (
                          <strong className={schedulerStatus.lastRunResult.status === 'SUCCESS' || schedulerStatus.lastRunResult.status === 'UNCHANGED' ? 'text-emerald-600' : 'text-rose-600'}>
                            {schedulerStatus.lastRunResult.status}
                          </strong>
                        ) : 'Žádný'}
                      </span>
                    </p>
                    <p className="flex justify-between border-b border-slate-50 pb-2">
                      <span className="font-semibold text-slate-500">Další na řadě pro rotaci:</span>
                      <span className="font-bold text-slate-800">{schedulerStatus.nextActToSync?.actCode || 'Není definován'}</span>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-xs text-slate-400">Data o stavu plánovače nejsou k dispozici.</div>
              )}

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs text-slate-500 space-y-2">
                <h4 className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-blue-500" /> Pravidla rotace předpisů (Priority Rotation List)
                </h4>
                <p className="leading-relaxed">
                  Abychom nevytěžovali API MV ČR a vyhověli smlouvě o užití, synchronizační engine běží v režimu rotace. Během každého ze 3 denních tiků vybere přesně jeden předpis, který byl nejdéle nesynchronizovaný, a u něj provede stažení a analýzu změn.
                </p>
              </div>
            </div>

            {/* Quota guard & locks status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

              {/* Lock card */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Lock className="w-4 h-4 text-indigo-500" /> Concurrency Lock Guard
                </h3>
                {loadingStatus ? (
                  <div className="h-10 bg-slate-50 rounded-lg animate-pulse"></div>
                ) : schedulerStatus?.lock?.isLocked ? (
                  <div className="space-y-3">
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center gap-3">
                      <Lock className="w-5 h-5 text-amber-600 shrink-0" />
                      <div>
                        <span className="text-xs font-bold text-amber-800 block">ZÁMEK AKTIVNÍ (ZAMKNUTO)</span>
                        <span className="text-[10px] text-amber-600 font-mono">Pouze 1 běžící synchronizace</span>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-500 space-y-1">
                      <p><span className="font-semibold">Vlastník:</span> <code className="bg-slate-50 px-1 py-0.5 rounded font-mono text-[10px] text-slate-700">{schedulerStatus.lock.lockOwnerId}</code></p>
                      <p><span className="font-semibold">Akvizice:</span> {schedulerStatus.lock.lockAcquiredAt ? new Date(schedulerStatus.lock.lockAcquiredAt).toLocaleTimeString('cs-CZ') : '-'}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center gap-3">
                      <Unlock className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <span className="text-xs font-bold text-emerald-800 block">ZÁMEK VOLNÝ</span>
                        <span className="text-[10px] text-emerald-600">Systém je připraven pro další běh</span>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      Lock Guard spolehlivě zabraňuje souběhu více procesů a zaručuje, že nikdy neproběhnou 2 volání paralelně, což by porušilo limit 1 spojení.
                    </p>
                  </div>
                )}
              </div>

              {/* Quota guard card */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Gauge className="w-4 h-4 text-emerald-500" /> Quota Guard (Denní limity)
                </h3>
                {loadingStatus ? (
                  <div className="h-10 bg-slate-50 rounded-lg animate-pulse"></div>
                ) : schedulerStatus ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700">Využití kvóty:</span>
                      <span className="font-black font-mono text-slate-900">{schedulerStatus.quota.usedToday} / {schedulerStatus.quota.maxDailyCalls} volání</span>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${
                          schedulerStatus.quota.isExceeded
                            ? 'bg-rose-600'
                            : schedulerStatus.quota.usedToday >= schedulerStatus.quota.targetDailyCalls
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min((schedulerStatus.quota.usedToday / schedulerStatus.quota.maxDailyCalls) * 100, 100)}%` }}
                      ></div>
                    </div>
                    <div className="text-[10px] text-slate-500 space-y-1">
                      <p><span className="font-semibold">Bezpečný cíl:</span> 3 volání/den</p>
                      <p><span className="font-semibold">Absolutní strop:</span> 5 volání/den (MV ČR)</p>
                      <p><span className="font-semibold">Stav kvóty:</span> {schedulerStatus.quota.isExceeded ? <strong className="text-rose-600">PŘEKROČENO - BLOKOVÁNO</strong> : <strong className="text-emerald-600">V NORMĚ (OK)</strong>}</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 text-xs text-slate-400">Data o kvótě nejsou dostupná.</div>
                )}
              </div>

            </div>
          </div>

          {/* Manual sync controller */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <Sparkles className="w-4 h-4 text-amber-500" /> Manuální synchronizace
              </h3>

              <form onSubmit={handleManualSync} className="space-y-4 text-xs">

                {/* Mode Selector */}
                <div className="flex items-center gap-4 bg-slate-50 p-2 rounded-xl border border-slate-200">
                  <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      checked={!useCustomAct}
                      onChange={() => setUseCustomAct(false)}
                      className="accent-slate-900"
                    />
                    Klíčový předpis
                  </label>
                  <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      checked={useCustomAct}
                      onChange={() => setUseCustomAct(true)}
                      className="accent-slate-900"
                    />
                    Libovolný předpis
                  </label>
                </div>

                {!useCustomAct ? (
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Vyberte klíčový zákon k rotaci:</label>
                    <select
                      value={manualActCode}
                      onChange={(e) => setManualActCode(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 font-medium bg-white text-slate-800"
                    >
                      {loadingStatus ? (
                        <option>Načítání...</option>
                      ) : schedulerStatus?.priorityActs ? (
                        schedulerStatus.priorityActs.map((act) => (
                          <option key={act.actCode} value={act.actCode}>
                            {act.actCode} - {act.title.length > 35 ? act.title.slice(0, 35) + '...' : act.title}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="89/2012">Zákon č. 89/2012 Sb. (OZ)</option>
                          <option value="292/2013">Zákon č. 292/2013 Sb. (ZŘS)</option>
                          <option value="99/1963">Zákon č. 99/1963 Sb. (OSŘ)</option>
                          <option value="359/1999">Zákon č. 359/1999 Sb. (zOSPOD)</option>
                        </>
                      )}
                    </select>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700 block">Číslo předpisu:</label>
                      <input
                        type="number"
                        placeholder="Např. 89"
                        value={customCislo}
                        onChange={(e) => setCustomCislo(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 font-mono font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700 block">Rok vydání:</label>
                      <input
                        type="number"
                        placeholder="Např. 2012"
                        value={customRok}
                        onChange={(e) => setCustomRok(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 font-mono font-medium"
                      />
                    </div>
                  </div>
                )}

                {/* Quota warn status */}
                {schedulerStatus && schedulerStatus.quota.usedToday >= schedulerStatus.quota.targetDailyCalls && (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-2 text-[10px] text-amber-800 font-medium">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Dnešní doporučená denní kvóta (3) byla dosažena. Pokračováním spotřebujete další z absolutního stropu 5/5.
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={syncing || (schedulerStatus?.quota?.isExceeded)}
                  className="w-full py-3 px-4 bg-slate-900 text-white font-bold rounded-xl text-xs hover:bg-slate-800 transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Probíhá synchronizace...' : 'Spustit okamžitou synchronizaci'}
                </button>
              </form>

              {/* Status and output logs of last sync */}
              {syncSuccess && (
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Synchronizace úspěšně dokončena!</span>
                  </div>
                  <div className="text-[11px] text-slate-600 space-y-1 font-mono">
                    <p>• Status: <strong>{syncSuccess.status}</strong></p>
                    <p>• Zákony staženy: {syncSuccess.recordsReceived}</p>
                    <p>• Nové verze: {syncSuccess.recordsNew}</p>
                    <p>• Trvání: {syncSuccess.durationMs} ms</p>
                    <p>• Zbývá v kvótě: {syncSuccess.quotaUsageIn24h ? (5 - syncSuccess.quotaUsageIn24h) : '-'}</p>
                  </div>
                </div>
              )}

              {syncError && (
                <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-rose-800">
                    <XCircle className="w-4 h-4 text-rose-600" />
                    <span>Synchronizace selhala:</span>
                  </div>
                  <p className="text-[11px] text-rose-700 font-mono leading-relaxed bg-white/50 p-2 rounded-lg border border-rose-100">
                    {syncError}
                  </p>
                </div>
              )}
            </div>

            {/* Fail-Closed Guard banner */}
            <div className="bg-rose-50/50 p-4 rounded-3xl border border-rose-200/60 text-xs text-rose-950 space-y-2">
              <h4 className="font-bold text-rose-900 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" /> FAIL-CLOSED Bezpečnostní pojistka
              </h4>
              <p className="leading-relaxed text-[11px]">
                Systém je striktně uzavřený vůči neočekávaným stavům. Pokud dojde k selhání API MV ČR, vypršení limitů, narušení integrity nebo nevalidním datům, synchronizační engine okamžitě přeruší zápis a zruší probíhající transakci. Nikdy nebudou zapsána falešná (dummy) data.
              </p>
            </div>
          </div>

        </div>
      )}
    </>
  );
};
