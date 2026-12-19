import React from 'react';
import { DollarSign, Check, X } from 'lucide-react';
import type { CoParentState } from './useCoParent';

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Čeká na schválení',
  APPROVED: 'Schváleno',
  REJECTED: 'Zamítnuto',
  SUPERSEDED: 'Nahrazeno novějším rozsudkem (historie)',
};

export const ExpensesSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, dashboard, newExpense, setNewExpense, handleCreateExpense, handleExpenseStatus } = cp;
  const expenses = dashboard?.expenses || [];
  return (
    <>
      {activeTab === 'expenses' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-blue-900" />
            Správa výdajů na děti
          </h2>
          <p className="text-xs text-slate-600">
            Nový výdaj čeká na schválení druhým členem prostoru; vlastní výdaj si schválit nemůžete.
          </p>
          <form onSubmit={handleCreateExpense} className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <input
              type="text"
              placeholder="Název výdaje (např. Kroužek, Boty)"
              value={newExpense.title}
              onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
              required
            />
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Částka (CZK)"
              value={newExpense.amount}
              onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
              required
            />
            <button type="submit" className="px-4 py-2 bg-blue-900 text-white rounded-xl text-xs font-bold cursor-pointer">
              + Přidat výdaj
            </button>
          </form>

          <div className="space-y-3">
            {expenses.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
                Zatím tu nejsou žádné výdaje.
              </div>
            )}
            {expenses.map((exp: any) => (
              <div key={exp.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{exp.title}</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {Number(exp.amount).toLocaleString('cs-CZ')} {exp.currency} • {exp.category} • {new Date(exp.createdAt).toLocaleDateString('cs-CZ')}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    exp.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800'
                    : exp.status === 'REJECTED' ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
                  }`}>
                    {STATUS_LABEL[exp.status] || exp.status}
                  </span>
                  {exp.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => handleExpenseStatus(exp.id, 'APPROVED')}
                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Schválit
                      </button>
                      <button
                        onClick={() => handleExpenseStatus(exp.id, 'REJECTED')}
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
    </>
  );
};
