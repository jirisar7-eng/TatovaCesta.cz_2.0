import React from 'react';
import { Folder, Backpack, BookOpen } from 'lucide-react';
import type { CoParentState } from './useCoParent';

// Dokumenty, věci a denní záznamy se zobrazují jen ze skutečných záznamů
// prostoru. Když žádné nejsou, říkáme to — nic nepředstíráme.
export const DocumentsItemsDailySection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, dashboard } = cp;
  const documents = dashboard?.documents || [];
  const items = dashboard?.items || [];
  const dailyUpdates = dashboard?.dailyUpdates || [];
  const childName = (childId: string) => {
    const child = (dashboard?.children || []).find((c: any) => c.id === childId);
    return child ? `${child.firstName} ${child.lastName}` : 'Dítě v prostoru';
  };
  return (
    <>
      {activeTab === 'documents' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Folder className="w-5 h-5 text-blue-900" />
            Dokumenty v prostoru
          </h2>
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
