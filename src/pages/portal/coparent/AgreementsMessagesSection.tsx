import React from 'react';
import { Handshake, MessageSquare, Folder, Send, ShieldAlert, CheckCircle } from 'lucide-react';
import type { CoParentState } from './useCoParent';
import { formatAgreementContent } from '../../../services/coparent/agreementText';

export const AgreementsMessagesSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, dashboard, newMessage, setNewMessage, newAgreement, setNewAgreement, caseFileNotice, handleSaveToCaseFile, handleSendMessage, handleCreateAgreement, conflictMode } = cp;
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

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
            Dohody vytvořené v CoParent Hubu slouží jako strukturovaný rámec pro oba rodiče. Dohody uložené v prostoru můžete uložit i do svého Osobního spisu. Uložení v aplikaci z dohody nedělá soudně schválený dokument.
            Import nového rozsudku nebo dohody přepíše aktuální údaje; původní dohoda se nemaže — zůstává níže jako historie s označením, od kdy platila a kdy byla nahrazena.
          </div>

          {dashboard?.agreements?.length ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[...dashboard.agreements].sort((a: any, b: any) => (a.status === 'SUPERSEDED' ? 1 : 0) - (b.status === 'SUPERSEDED' ? 1 : 0) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((agr: any) => (
                <div key={agr.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{agr.title}</h3>
                    <p className="text-sm leading-relaxed text-slate-700 mt-1 whitespace-pre-wrap">{formatAgreementContent(agr.content)}</p>
                    <span className={`inline-block mt-3 px-2.5 py-1 rounded-lg text-xs font-bold ${agr.status === 'SUPERSEDED' ? 'bg-slate-200 text-slate-700' : 'bg-emerald-100 text-emerald-800'}`}>
                      {agr.status === 'ACCEPTED' ? 'Aktuálně platná dohoda' : agr.status === 'SUPERSEDED' ? 'Nahrazená dohoda (historie)' : agr.status === 'REJECTED' ? 'Zamítnutá dohoda' : 'Navržená dohoda'}
                    </span>
                    <span className="block mt-1 text-sm text-slate-500">
                      Vytvořeno {new Date(agr.createdAt).toLocaleString('cs-CZ')}
                      {agr.status === 'SUPERSEDED' && agr.updatedAt
                        ? ` · nahrazena novějším rozsudkem/dohodou ${new Date(agr.updatedAt).toLocaleString('cs-CZ')}`
                        : ''}
                    </span>
                  </div>
                  <button
                    onClick={() => handleSaveToCaseFile(agr.title, 'agreement', formatAgreementContent(agr.content))}
                    className="w-full min-h-11 px-4 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Folder className="w-4 h-4" />
                    Uložit do mého spisu
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-sm font-bold text-slate-800">Zatím tu není žádná dohoda</p>
              <p className="text-xs text-slate-500 mt-1">Navrhněte první dohodu formulářem níže, nebo ji vytvořte importem rozsudku z přehledu.</p>
            </div>
          )}

          <form onSubmit={handleCreateAgreement} className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Navrhnout novou dohodu</h3>
            <input
              type="text"
              placeholder="Název dohody"
              value={newAgreement.title}
              onChange={(e) => setNewAgreement({ ...newAgreement, title: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              required
            />
            <textarea
              rows={4}
              placeholder="Obsah dohody (věcně a konkrétně: co, kdy, kde)"
              value={newAgreement.content}
              onChange={(e) => setNewAgreement({ ...newAgreement, content: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              required
            />
            <button type="submit" className="px-4 py-2 bg-blue-900 text-white rounded-xl text-xs font-bold cursor-pointer">
              Uložit návrh dohody
            </button>
            <p className="text-[11px] text-slate-500">Návrh se uloží se stavem „navržená“. Nejde o soudně schválenou dohodu.</p>
          </form>
        </div>
      )}

      {/* TAB 5: MESSAGES */}
      {activeTab === 'messages' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-900" />
              Komunikace rodičů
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
              V režimu vysokého konfliktu je přímý chat vypnutý. Použijte záložku Žádosti.
            </div>
          )}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
            Zprávy se ukládají tak, jak je napíšete — aplikace je automaticky nekontroluje,
            nepřepisuje ani nehodnotí podle metody BIFF. BIFF (stručně, věcně, zdvořile, pevně)
            je jen doporučený styl psaní, který si hlídáte sami.
          </div>
          <div className="space-y-4 max-h-96 overflow-y-auto p-4 rounded-2xl bg-slate-50 border border-slate-200">
            {!dashboard?.recentMessages?.length && (
              <p className="text-xs text-slate-500 py-4 text-center">Zatím tu nejsou žádné zprávy.</p>
            )}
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
                  onClick={() => handleSaveToCaseFile(`Zpráva (${new Date(msg.createdAt).toLocaleDateString('cs-CZ')})`, 'communication', msg.content)}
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
                placeholder="Napište věcnou zprávu druhému rodiči..."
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
