import React from 'react';
import { DollarSign } from 'lucide-react';
import type { CoParentState } from './useCoParent';

export const ExpensesSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, space, dashboard, newExpense, setNewExpense, handleCreateExpense } = cp;
  return (
    <>
      {/* TAB 7: EXPENSES */}
      {activeTab === 'expenses' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-blue-900" />
            Správa výdajů na děti
          </h2>
          <form onSubmit={handleCreateExpense} className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <input
              type="text"
              placeholder="Název výdaje (např. Kroužek, Boty)"
              value={newExpense.title}
              onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <input
              type="number"
              placeholder="Částka (CZK)"
              value={newExpense.amount}
              onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <button type="submit" className="px-4 py-2 bg-blue-900 text-white rounded-xl text-xs font-bold cursor-pointer">
              + Přidat výdaj
            </button>
          </form>

          <div className="space-y-3">
            {dashboard?.pendingExpenses?.map((exp: any) => (
              <div key={exp.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{exp.title}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{exp.amount} {exp.currency} • {exp.category}</div>
                </div>
                <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-lg text-xs font-bold">{exp.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
