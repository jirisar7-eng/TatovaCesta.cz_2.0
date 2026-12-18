import React from 'react';
import { Sparkles } from 'lucide-react';
import type { AiControlCenterState } from './useAiModelControlCenter';

export const CouncilTab: React.FC<{ c: AiControlCenterState }> = ({ c }) => {
  const { models, councilSim, setCouncilSim, councilResult, councilSimulating, handleRunCouncilSimulation } = c;
  return (
    <>
      {/* TAB 6: AI COUNCIL & DELEGATION SIMULATOR VIEW */}
        <div className="p-6 bg-slate-900/60 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="font-bold text-base text-slate-100 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                AI Council & Delegace Workflow Simulator
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Simulace multimodálního rozhodování AI Council (Grok-2/OpenRouter/ChatGPT vs Gemini) a kontrola policy bran v reálném čase.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* SIMULATOR CONFIG FORM */}
            <div className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">Nastavení Simulace</h4>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Hlavní Orchestrátor (Primary)</label>
                <select
                  value={councilSim.orchestratorModelKey}
                  onChange={(e) => setCouncilSim(p => ({ ...p, orchestratorModelKey: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl p-2.5 focus:border-amber-500"
                >
                  {models.filter(m => m.enabled).map(m => (
                    <option key={m.key} value={m.key}>
                      {m.displayName} ({m.providerName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Režim AI Council Workflow</label>
                <select
                  value={councilSim.mode}
                  onChange={(e) => setCouncilSim(p => ({ ...p, mode: e.target.value as any }))}
                  className="w-full bg-slate-900 border border-slate-700 text-amber-300 font-bold text-xs rounded-xl p-2.5 focus:border-amber-500"
                >
                  <option value="SEQUENTIAL">SEQUENTIAL (Sériové předávání podle rolí)</option>
                  <option value="PARALLEL">PARALLEL (Paralelní vypracování specialisty)</option>
                  <option value="EVALUATION">EVALUATION (Oponentura a nezávislá kontrola)</option>
                  <option value="SYNTHESIS">SYNTHESIS (Kombinovaný multimodální výstup)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Název Úkolu</label>
                <input
                  type="text"
                  value={councilSim.taskTitle}
                  onChange={(e) => setCouncilSim(p => ({ ...p, taskTitle: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl p-2.5"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-900">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-300">
                  <input
                    type="checkbox"
                    checked={councilSim.sensitiveData}
                    onChange={(e) => setCouncilSim(p => ({ ...p, sensitiveData: e.target.checked }))}
                    className="rounded bg-slate-800 border-slate-700 text-amber-500"
                  />
                  <span>🛡️ Obsahuje citlivá / právní data</span>
                </label>
              </div>

              <button
                onClick={handleRunCouncilSimulation}
                disabled={councilSimulating}
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-amber-950 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 fill-current" />
                {councilSimulating ? 'Generuji Plán Council...' : 'Spustit Simulaci Council'}
              </button>
            </div>

            {/* COUNCIL WORKFLOW RESULTS DISPLAY */}
            <div className="md:col-span-2 p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                <span>Výsledný Řízený Plán Delegace (Council Execution Plan)</span>
                {councilResult && (
                  <span className={`px-2.5 py-0.5 rounded font-bold text-[10px] ${
                    councilResult.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}>
                    {councilResult.status}
                  </span>
                )}
              </h4>

              {councilResult ? (
                <div className="space-y-3">
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-300 flex justify-between">
                    <span>Orchestrátor: <strong className="text-amber-300">{councilResult.orchestratorModelKey}</strong></span>
                    <span>Režim: <strong className="text-indigo-300">{councilResult.mode}</strong></span>
                    <span>Kroků: <strong className="text-emerald-400">{councilResult.steps.length}</strong></span>
                  </div>

                  <div className="space-y-2">
                    {councilResult.steps.map((step: any, idx: number) => (
                      <div
                        key={idx}
                        className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                          step.policyEvaluation?.allowed
                            ? 'bg-slate-900/80 border-slate-800'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-100 flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-slate-800 text-amber-400 flex items-center justify-center text-[10px] font-extrabold">
                              #{step.stepIndex}
                            </span>
                            {step.stepTitle}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            step.policyEvaluation?.allowed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                          }`}>
                            {step.policyEvaluation?.allowed ? 'ALLOW' : 'DENY'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                          <span>Delegováno na: <strong className="text-indigo-300">{step.targetAgentOrModel}</strong></span>
                          <span>Úloha: {step.taskType}</span>
                        </div>

                        <p className="text-[11px] text-slate-400 italic">{step.policyEvaluation?.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                  Klikněte na "Spustit Simulaci Council" pro vygenerování a bezpečnostní posouzení delegovaného plánu.
                </div>
              )}
            </div>
          </div>
        </div>
    </>
  );
};
