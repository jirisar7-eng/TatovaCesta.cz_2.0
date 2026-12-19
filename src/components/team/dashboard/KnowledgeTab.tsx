import React from 'react';
import { BookOpen } from 'lucide-react';
import type { TeamCenterDashboardState } from './useTeamCenterDashboard';

type Props = Pick<TeamCenterDashboardState, 'activeTab' | 'knowledgeItems' | 'knowledgeForm' | 'setKnowledgeForm' | 'savingKnowledge' | 'saveKnowledge' | 'deleteKnowledge'>;

export const KnowledgeTab: React.FC<Props> = ({ activeTab, knowledgeItems, knowledgeForm, setKnowledgeForm, savingKnowledge, saveKnowledge, deleteKnowledge }) => {
  if (activeTab !== 'knowledge') return null;
  const input = 'w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm';
  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
      <div>
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-indigo-600" /> Znalostní báze a metodiky pro tým
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">Doporučené krizové postupy, vzory podání a etický kodex dobrovolníka. Základní metodiky jsou pevné, přidané položky lze upravit i smazat (oprávnění team.knowledge.edit).</p>
      </div>
      {knowledgeItems.length === 0 && <p className="text-sm text-slate-500">Znalostní báze je prázdná nebo se nepodařila načíst.</p>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {knowledgeItems.map((item) => (
          <div key={item.id} className="p-5 rounded-3xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-4">
            <div>
              <span className="text-sm font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">{item.category}</span>
              <h3 className="text-sm font-bold text-slate-900 mt-2 mb-1">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.summary}</p>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{item.content}</div>
            <div className="flex gap-2">
              <button onClick={() => setKnowledgeForm({ ...item })} className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-300 text-sm font-bold cursor-pointer">Upravit</button>
              <button onClick={() => deleteKnowledge(item.id)} className="min-h-[44px] px-4 rounded-xl bg-white border border-rose-300 text-rose-700 text-sm font-bold cursor-pointer">Smazat</button>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={saveKnowledge} className="pt-4 border-t border-slate-200 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">{knowledgeForm.id ? 'Upravit metodiku' : 'Přidat metodiku'}</h3>
        <input required value={knowledgeForm.title} onChange={(e) => setKnowledgeForm({ ...knowledgeForm, title: e.target.value })} placeholder="Název" className={input} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input value={knowledgeForm.category} onChange={(e) => setKnowledgeForm({ ...knowledgeForm, category: e.target.value })} placeholder="Kategorie" className={input} />
          <input value={knowledgeForm.summary} onChange={(e) => setKnowledgeForm({ ...knowledgeForm, summary: e.target.value })} placeholder="Krátké shrnutí" className={input} />
        </div>
        <textarea required rows={5} value={knowledgeForm.content} onChange={(e) => setKnowledgeForm({ ...knowledgeForm, content: e.target.value })} placeholder="Obsah metodiky" className={`${input} py-3`} />
        <div className="flex gap-2">
          <button type="submit" disabled={savingKnowledge} className="min-h-[44px] px-5 rounded-xl bg-blue-800 text-white text-sm font-bold cursor-pointer disabled:opacity-50">{savingKnowledge ? 'Ukládám…' : 'Uložit metodiku'}</button>
          {knowledgeForm.id && <button type="button" onClick={() => setKnowledgeForm({ id: '', title: '', category: 'Metodika', summary: '', content: '' })} className="min-h-[44px] px-4 rounded-xl border border-slate-300 text-sm font-bold cursor-pointer">Zrušit úpravu</button>}
        </div>
      </form>
    </div>
  );
};
