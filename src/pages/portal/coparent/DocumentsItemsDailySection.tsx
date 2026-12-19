import React from 'react';
import { Folder, Backpack, BookOpen } from 'lucide-react';
import type { CoParentState } from './useCoParent';
import { displayChildName } from '../../../services/coparent/childName';

// Dokumenty, věci a denní záznamy se zobrazují jen ze skutečných záznamů
// prostoru. Když žádné nejsou, říkáme to — nic nepředstíráme.
export const DocumentsItemsDailySection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, dashboard, newDocument, setNewDocument, handleCreateDocument, newItem, setNewItem, handleCreateItem, newDaily, setNewDaily, handleCreateDaily } = cp;
  const documents = dashboard?.documents || [];
  const items = dashboard?.items || [];
  const dailyUpdates = dashboard?.dailyUpdates || [];
  const childName = (childId: string) => {
    const child = (dashboard?.children || []).find((c: any) => c.id === childId);
    return child ? displayChildName(child) : 'Dítě v prostoru';
  };
  return (
    <>
      {activeTab === 'documents' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Folder className="w-5 h-5 text-blue-900" />
            Dokumenty v prostoru
          </h2>

          <form onSubmit={handleCreateDocument} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Sdílet dokument s druhým rodičem</h3>
            <p className="text-sm text-slate-600">Uloží se název a odkaz (https) do sdíleného prostoru; soubor samotný sem nenahráváte.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Název dokumentu</label>
                <input required value={newDocument.title} onChange={e => setNewDocument({ ...newDocument, title: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Odkaz https (nepovinný)</label>
                <input type="url" value={newDocument.fileUrl} onChange={e => setNewDocument({ ...newDocument, fileUrl: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" placeholder="https://…" /></div>
            </div>
            <button type="submit" className="min-h-[44px] px-5 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-sm font-bold cursor-pointer">Sdílet dokument</button>
          </form>
          {documents.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <Folder className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-800">Žádné dokumenty v prostoru</p>
              <p className="text-xs text-slate-500 mt-1">V tomto prostoru zatím není uložený žádný dokument.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((doc: any) => (
                <div key={doc.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{doc.title}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {doc.category} • {new Date(doc.createdAt).toLocaleDateString('cs-CZ')}
                    </div>
                  </div>
                  {doc.fileUrl && (
                    <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-blue-900 underline shrink-0">
                      Otevřít
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'items' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Backpack className="w-5 h-5 text-blue-900" />
            Věci dítěte
          </h2>

          <form onSubmit={handleCreateItem} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Evidovat věc dítěte</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Název věci</label>
                <input required value={newItem.name} onChange={e => setNewItem({ ...newItem, name: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Kde věc je</label>
                <input value={newItem.location} onChange={e => setNewItem({ ...newItem, location: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" placeholder="Např. U tatínka" /></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">U koho věc je</label>
                <select value={newItem.holderId} onChange={e => setNewItem({ ...newItem, holderId: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="">U mě</option>
                  {(dashboard?.members || []).map((m: any) => (
                    <option key={m.userId} value={m.userId}>{m.user?.name || 'Rodič'}</option>
                  ))}
                </select></div>
            </div>
            <button type="submit" className="min-h-[44px] px-5 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-sm font-bold cursor-pointer">Uložit věc</button>
          </form>
          {items.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-sm font-bold text-slate-800">Žádné evidované věci</p>
              <p className="text-xs text-slate-500 mt-1">V tomto prostoru zatím není evidovaná žádná věc dítěte.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item: any) => (
                <div key={item.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                  <div className="font-bold text-slate-900 text-sm">{item.name}</div>
                  <span className="text-xs text-slate-600">{item.location || 'Místo není uvedené'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'daily' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-900" />
            Denní záznamy o dětech
          </h2>

          <form onSubmit={handleCreateDaily} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Přidat denní záznam pro druhého rodiče</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Dítě</label>
                <select value={newDaily.childId || dashboard?.children?.[0]?.id || ''} onChange={e => setNewDaily({ ...newDaily, childId: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  {(dashboard?.children || []).map((c: any) => (
                    <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>
                  ))}
                </select></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Nálada</label>
                <select value={newDaily.mood} onChange={e => setNewDaily({ ...newDaily, mood: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="HAPPY">Veselá</option><option value="CALM">Klidná</option>
                  <option value="TIRED">Unavená</option><option value="SAD">Smutná</option>
                  <option value="ANGRY">Naštvaná</option>
                </select></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Zdraví</label>
                <input value={newDaily.healthNotes} onChange={e => setNewDaily({ ...newDaily, healthNotes: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Škola / den</label>
                <input value={newDaily.schoolNotes} onChange={e => setNewDaily({ ...newDaily, schoolNotes: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
            </div>
            <button type="submit" className="min-h-[44px] px-5 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-sm font-bold cursor-pointer">Uložit denní záznam</button>
          </form>
          {dailyUpdates.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-sm font-bold text-slate-800">Žádné denní záznamy</p>
              <p className="text-xs text-slate-500 mt-1">V tomto prostoru zatím není uložený žádný denní záznam.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {dailyUpdates.map((u: any) => (
                <div key={u.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-sm">{childName(u.childId)}</span>
                    <span className="text-xs text-slate-500">{new Date(u.date).toLocaleDateString('cs-CZ')}</span>
                  </div>
                  <p className="text-xs text-slate-600">Nálada: {u.mood}</p>
                  {u.healthNotes && <p className="text-xs text-slate-700 whitespace-pre-wrap">Zdraví: {u.healthNotes}</p>}
                  {u.schoolNotes && <p className="text-xs text-slate-700 whitespace-pre-wrap">Škola: {u.schoolNotes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};
