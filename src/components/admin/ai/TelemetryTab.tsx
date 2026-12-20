import React from 'react';
import { Info } from 'lucide-react';
import type { AiControlCenterState } from './useAiModelControlCenter';

export const TelemetryTab: React.FC<{ c: AiControlCenterState }> = ({ c }) => {
  const { models, stats } = c;
  return (
    <>
      {/* TAB 4: MEASURED TELEMETRY VIEW */}
        <div className="p-6 bg-slate-900/60 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-slate-100">Naměřená Telemetrie a Spotřeba</h3>
              <p className="text-xs text-slate-400">Spotřeba tokenů, latence a chybovost podle modelů. Počítá se jen od posledního startu serveru (data jsou v paměti); 0 znamená, že od startu nebylo zaznamenáno žádné volání přes tento server; — znamená neznámou hodnotu.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-bold">
                0-PII Sanitováno
              </span>
            </div>
          </div>

          {/* GOOGLE AI PRO SUBSCRIPTION NOTICE */}
          <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold text-amber-200 block mb-0.5">Upozornění ke kvótám předplatného Google AI Pro:</strong>
              Google AI Pro Subscription usage <strong>NOT_AVAILABLE_THROUGH_CURRENT_API</strong>.
              Oficiální Gemini API neposkytuje telemetrii spotřeby osobního předplatného Google AI Pro. Všechna zobrazená data představují reálnou API Quota telemetrii projektového klíče Synthesis.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-400 block font-semibold">Prompt Tokeny</span>
              <p className="text-xl font-extrabold text-slate-100 mt-1">
                {stats?.tokenUsage?.promptTokens?.toLocaleString() ?? '—'}
              </p>
            </div>
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-400 block font-semibold">Completion Tokeny</span>
              <p className="text-xl font-extrabold text-slate-100 mt-1">
                {stats?.tokenUsage?.completionTokens?.toLocaleString() ?? '—'}
              </p>
            </div>
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-400 block font-semibold">Celkem Tokenů</span>
              <p className="text-xl font-extrabold text-indigo-400 mt-1">
                {stats?.tokenUsage?.totalTokens?.toLocaleString() ?? '—'}
              </p>
            </div>
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-400 block font-semibold">Odhadované Náklady</span>
              <p className="text-xl font-extrabold text-sky-400 mt-1">
                {stats?.estimatedCostUsd == null ? '—' : `$${stats.estimatedCostUsd.toFixed(6)}`}
              </p>
            </div>
          </div>

          {/* DETAILED PER-MODEL TELEMETRY TABLE */}
          <div className="mt-6 space-y-3">
            <h4 className="font-bold text-sm text-slate-200">Telemetrický Přehled po Modelech</h4>
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase font-bold border-b border-slate-800">
                  <tr>
                    <th className="p-3">Model & Provider</th>
                    <th className="p-3">API Model ID</th>
                    <th className="p-3">Volání / Chyby</th>
                    <th className="p-3">Latence (Avg / P95)</th>
                    <th className="p-3">Typ Kvóty</th>
                    <th className="p-3">Stav Kvóty</th>
                    <th className="p-3 text-right">Náklady</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-slate-900/40">
                  {models.map((m) => {
                    const tel = (m as any).telemetry;
                    return (
                      <tr key={m.id} className="hover:bg-slate-800/30 transition-all">
                        <td className="p-3">
                          <div className="font-bold text-slate-200">{m.displayName}</div>
                          <div className="text-[10px] text-slate-400">{m.providerName}</div>
                        </td>
                        <td className="p-3 font-mono text-indigo-300">
                          {m.modelName}
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-slate-200">{tel?.totalRequests || m.stats?.requestCount || 0}</span>
                          {' / '}
                          <span className={tel?.totalErrors ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                            {tel?.totalErrors || 0}
                          </span>
                        </td>
                        <td className="p-3 font-mono">
                          {(tel?.avgLatencyMs ?? m.stats?.avgLatencyMs) == null ? '—' : `${tel?.avgLatencyMs ?? m.stats?.avgLatencyMs}ms`} / {tel?.p95LatencyMs == null ? '—' : `${tel.p95LatencyMs}ms`}
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono">
                            {tel?.quotaType || 'API_QUOTA'}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            m.providerKey === 'gemini'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}>
                            {m.providerKey === 'gemini' ? 'NOT_AVAILABLE_THROUGH_CURRENT_API' : (tel?.quotaStatus || 'BEZ DAT')}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono text-emerald-400 font-bold">
                          {(tel?.totalCostUsd ?? m.stats?.estimatedCostUsd) == null ? '—' : `$${(tel?.totalCostUsd ?? m.stats?.estimatedCostUsd).toFixed(6)}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
    </>
  );
};
