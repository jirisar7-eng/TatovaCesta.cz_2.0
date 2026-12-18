import React from 'react';
import { ShieldCheck, Lock, Activity } from 'lucide-react';
import type { AiControlCenterState } from './useAiModelControlCenter';

export const PolicyTab: React.FC<{ c: AiControlCenterState }> = ({ c }) => {
  const { globalPolicy, handleSaveGlobalPolicy } = c;
  return (
    <>
      {/* TAB 4: GLOBAL POLICY VIEW */}
        <div className="p-6 bg-slate-900/60 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="font-bold text-base text-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                Centrální Bezpečnostní a Runtime Politika AI
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Globální baseline pravidla pro oprávnění, citlivá data, nástroje a rozpočet.
              </p>
            </div>
            <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-bold">
              Default DENY Enforced
            </span>
          </div>

          {globalPolicy && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Security & Data Policy */}
              <div className="p-5 bg-slate-950 rounded-xl border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                  <Lock className="w-4 h-4" /> Datová & Bezpečnostní Politika
                </h4>
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300 font-semibold">Správa Citlivých Dat</span>
                    <select
                      value={globalPolicy.sensitiveDataPolicy}
                      onChange={(e) => handleSaveGlobalPolicy({ sensitiveDataPolicy: e.target.value })}
                      className="bg-slate-950 border border-slate-700 text-emerald-400 font-bold rounded px-2 py-1 text-xs"
                    >
                      <option value="ALLOW_SECURE">ALLOW_SECURE (Pouze vybrané modely)</option>
                      <option value="DENY">DENY (Aktivně blokovat)</option>
                      <option value="ANONYMIZE_REQUIRED">ANONYMIZE_REQUIRED</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300 font-semibold">Zpracování Právních Dat</span>
                    <select
                      value={globalPolicy.legalDataPolicy}
                      onChange={(e) => handleSaveGlobalPolicy({ legalDataPolicy: e.target.value })}
                      className="bg-slate-950 border border-slate-700 text-indigo-400 font-bold rounded px-2 py-1 text-xs"
                    >
                      <option value="RESTRICTED">RESTRICTED (Vyžaduje legalDataAllowed=true)</option>
                      <option value="ALLOW_ALL">ALLOW_ALL</option>
                      <option value="DENY">DENY</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300 font-semibold">Politika Nástrojů (Tools/FC)</span>
                    <span className="font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      {globalPolicy.toolsPolicy}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300 font-semibold">Vision / Dokumenty Politika</span>
                    <span className="font-mono text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                      {globalPolicy.visionPolicy} / {globalPolicy.documentPolicy}
                    </span>
                  </div>
                </div>
              </div>

              {/* Limits & Delegation Limits */}
              <div className="p-5 bg-slate-950 rounded-xl border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                  <Activity className="w-4 h-4" /> Runtime Limity & Delegace
                </h4>
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300 font-semibold">Max Výstupní Tokeny</span>
                    <span className="font-mono text-slate-100 font-bold">{globalPolicy.maxTokens?.toLocaleString()}</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300 font-semibold">Timeout / Max Retries</span>
                    <span className="font-mono text-slate-100 font-bold">{globalPolicy.timeoutMs} ms / {globalPolicy.retryLimit}x</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300 font-semibold">Delegace Povolena</span>
                    <span className={`font-bold px-2 py-0.5 rounded ${globalPolicy.delegationEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {globalPolicy.delegationEnabled ? 'ANO' : 'NE'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300 font-semibold">Max Hloubka Delegace / Max Workerů</span>
                    <span className="font-mono text-amber-300 font-bold">{globalPolicy.maxDelegationDepth} úrovně / {globalPolicy.maxWorkersPerTask} workerů</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
    </>
  );
};
