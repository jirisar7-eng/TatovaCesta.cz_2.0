import React from 'react';
import { Cpu, Edit2 } from 'lucide-react';
import type { AiControlCenterState } from './useAiModelControlCenter';

export const RolesTab: React.FC<{ c: AiControlCenterState }> = ({ c }) => {
  const { models, modelOverrides, setEditingRoleModel, setRoleForm } = c;
  return (
    <>
      {/* TAB 5: MODEL ROLES & OVERRIDES VIEW */}
        <div className="p-6 bg-slate-900/60 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="font-bold text-base text-slate-100 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-indigo-400" />
                Role Modelů a Bezpečnostní Overrides
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Konfigurace architektonických rolí (Orchestrator, Specialist, Worker, Evaluator) a model-specific restrikcí.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {models.map((m) => {
              const override = modelOverrides[m.key] || {};
              const effectiveRole = m.role || override.role || 'WORKER';

              return (
                <div key={m.id} className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3 relative hover:border-slate-700 transition-all">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-bold text-sm text-slate-100 block">{m.displayName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{m.providerName} • {m.key}</span>
                    </div>
                    <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase border ${
                      effectiveRole.includes('ORCHESTRATOR')
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : effectiveRole === 'SPECIALIST'
                        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                        : effectiveRole === 'EVALUATOR'
                        ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}>
                      {effectiveRole}
                    </span>
                  </div>

                  <div className="text-xs space-y-1.5 pt-2 border-t border-slate-900 text-slate-400">
                    <div className="flex justify-between">
                      <span>Legal Data:</span>
                      <span className={`font-bold ${m.legalDataAllowed ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {m.legalDataAllowed ? 'POVOLENO' : 'ZAKÁZÁNO'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Max Hloubka Delegace:</span>
                      <span className="font-mono text-slate-200">{override.maxDelegationDepth ?? 3}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setEditingRoleModel(m);
                      setRoleForm({
                        role: effectiveRole,
                        delegationEnabled: override.delegationEnabled ?? true,
                        maxDelegationDepth: override.maxDelegationDepth ?? 3,
                        maxWorkersPerTask: override.maxWorkersPerTask ?? 5,
                        sensitiveDataPolicy: override.sensitiveDataPolicy || 'INHERIT'
                      });
                    }}
                    className="w-full py-1.5 mt-2 bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Upravit Role & Policy
                  </button>
                </div>
              );
            })}
          </div>
        </div>
    </>
  );
};
