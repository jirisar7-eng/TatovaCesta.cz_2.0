import React from 'react';
import { Handshake, MessageSquare, Folder, Send, ShieldAlert, CheckCircle } from 'lucide-react';
import type { CoParentState } from './useCoParent';

export const AgreementsMessagesSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, space, dashboard, newMessage, setNewMessage, caseFileNotice, handleSaveToCaseFile, handleSendMessage, conflictMode } = cp;
  return (
    <>
      {/* TAB 4: AGREEMENTS */}
      {activeTab === 'agreements' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Handshake className="w-5 h-5 text-blue-900" />
              Soudní i mimosoudní dohody rodičů
            </h2>
            {caseFileNotice && (
              <div className="px-3 py-1.5 bg-emerald-100 text-emerald-900 text-xs font-bold rounded-xl flex items-center gap-1.5 animate-fade-in">
                <CheckCircle className="w-4 h-4 text-emerald-700" />
                {caseFileNotice}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
            Dohody vytvořené v CoParent Hubu slouží jako strukturovaný rámec pro oba rodiče. Platné i navržené dohody můžete jedním kliknutím uložit přímo do Osobního spisu pro právní potřeby nebo OSPOD.
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {dashboard?.space?.agreements && dashboard.space.agreements.length > 0 ? (
              dashboard.space.agreements.map((agr: any) => (
                <div key={agr.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{agr.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 whitespace-pre-wrap">{agr.content}</p>
                    <span className="inline-block mt-3 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold">
                      {agr.status === 'ACCEPTED' ? 'Platná dohoda' : 'Navržená dohoda'}
                    </span>
                  </div>
                  <button
                    onClick={() => handleSaveToCaseFile(agr.title, 'agreement', agr.content)}
                    className="w-full px-4 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Folder className="w-4 h-4" />
                    Uložit do mého spisu
                  </button>
                </div>
              ))
            ) : (
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Harmonogram střídavé péče (Příklad dohody)</h3>
                  <p className="text-xs text-slate-600 mt-1">Předání probíhá každé sudé pondělí v 16:00 na určeném místě u školy.</p>
                  <span className="inline-block mt-3 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold">Doporučený vzor</span>
                </div>
                <button
                  onClick={() => handleSaveToCaseFile('Harmonogram střídavé péče a dohoda o předávání', 'agreement', 'Předání probíhá každé sudé pondělí v 16:00 na určeném místě u školy.')}
                  className="w-full px-4 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Folder className="w-4 h-4" />
                  Uložit do mého spisu
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: MESSAGES */}
      {activeTab === 'messages' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-900" />
              Auditní komunikace (Chat & BIFF zprávy)
            </h2>
            {caseFileNotice && (
              <div className="px-3 py-1.5 bg-emerald-100 text-emerald-900 text-xs font-bold rounded-xl flex items-center gap-1.5 animate-fade-in">
                <CheckCircle className="w-4 h-4 text-emerald-700" />
                {caseFileNotice}
              </div>
            )}
          </div>
          {conflictMode === 'HIGH_CONFLICT' && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
              V režimu Vysoký konflikt (HIGH_CONFLICT) je přímý chat deaktivován. Použijte záložku Žádosti.
            </div>
          )}
          <div className="space-y-4 max-h-96 overflow-y-auto p-4 rounded-2xl bg-slate-50 border border-slate-200">
            {dashboard?.recentMessages?.map((msg: any) => (
              <div key={msg.id} className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-bold text-blue-900">{msg.sender?.name || 'Uživatel'}</span>
                    <span>{new Date(msg.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-slate-800">{msg.content}</p>
                </div>
                <button
                  onClick={() => handleSaveToCaseFile(`BIFF Zpráva (${new Date(msg.createdAt).toLocaleDateString()})`, 'biff_communication', msg.content)}
                  title="Uložit komunikaci do mého spisu"
                  className="p-2 text-slate-400 hover:text-blue-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  <Folder className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          {conflictMode !== 'HIGH_CONFLICT' && (
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Napište zprávu druhému rodiči (záznam je auditován)..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
              <button type="submit" className="px-6 py-2.5 bg-blue-900 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer">
                <Send className="w-4 h-4" />
                Odeslat
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
};
