import React from 'react';
import { Home, Calendar, MessageSquare, DollarSign, Send, Clock, MapPin, FileText, Sparkles, Users, UserPlus } from 'lucide-react';
import type { CoParentState } from './useCoParent';
import { displayChildName } from '../../../services/coparent/childName';

export const OverviewSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, space, dashboard, setShowJudgmentModal, setShowInviteModal, setActiveTab } = cp;
  return (
    <>
      {/* TAB 1: OVERVIEW & DASHBOARD */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* AI Judgment Import Banner */}
          <div className="bg-gradient-to-r from-indigo-900 to-purple-900 rounded-3xl p-6 text-white shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20">
                <Sparkles className="w-8 h-8 text-indigo-300" />
              </div>
              <div>
                <h3 className="text-base font-bold">Automatické nastavení z rozsudku nebo dohody</h3>
                <p className="text-xs text-indigo-200 mt-0.5">Nahrajte PDF či text rozsudku; nástroj z něj zkusí vytěžit údaje a po vašem potvrzení je uloží do prostoru. Výsledek vždy zkontrolujte.</p>
              </div>
            </div>
            <button
              onClick={() => setShowJudgmentModal(true)}
              className="px-5 py-3 bg-white text-indigo-900 rounded-xl text-xs font-bold cursor-pointer hover:bg-indigo-50 shadow-md transition-all shrink-0 flex items-center gap-2"
            >
              <FileText className="w-4 h-4 text-indigo-700" />
              📄 Nahrát rozsudek / dohodu pro automatické nastavení
            </button>
          </div>


          {/* Rodiče v prostoru — přidání druhého rodiče přímo z přehledu */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-900" />
                  Rodiče v tomto prostoru
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {(dashboard?.members?.length || 0) > 1
                    ? `Prostor sdílejí: ${(dashboard.members || []).map((m: any) => m.user?.name || 'Rodič').join(' a ')}. Kalendář, předání, výdaje, zprávy, dohody i dokumenty vidíte oba.`
                    : 'Zatím jste v prostoru sami. Pozvěte druhého rodiče — po přijetí pozvánky budete sdílet kalendář, předání, výdaje, zprávy, dohody i dokumenty.'}
                </p>
                {(dashboard?.pendingInvites?.length || 0) > 0 && (
                  <div className="text-sm text-amber-800 mt-2 space-y-1">
                    {dashboard.pendingInvites.map((i: any) => (
                      <p key={i.id}>
                        Čeká na přijetí: <span className="font-bold">{i.email}</span>
                        {i.code && (
                          <>
                            {' '}· kód pozvánky:{' '}
                            <code className="font-mono font-bold tracking-wider text-blue-900 bg-blue-50 border border-blue-200 rounded-lg px-2 py-0.5 select-all">{i.code}</code>
                          </>
                        )}
                      </p>
                    ))}
                    <p>Pozvánku posíláme e-mailem; kód je tu i v Nastavení jako záloha. Přijmout ji může jen účet s pozvaným e-mailem.</p>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <button
                  onClick={() => setShowInviteModal(true)}
                  className="min-h-[44px] px-5 py-3 bg-blue-900 text-white rounded-xl text-sm font-bold cursor-pointer hover:bg-blue-800 flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  Pozvat druhého rodiče
                </button>
                <button
                  onClick={() => setActiveTab('settings')}
                  className="min-h-[44px] px-5 py-3 bg-white text-blue-900 border border-blue-900 rounded-xl text-sm font-bold cursor-pointer hover:bg-slate-50"
                >
                  Mám kód od druhého rodiče
                </button>
              </div>
            </div>
          </div>

          {/* Today Section */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-900" />
                Dnešní den v péči
              </h2>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200">
                {new Date().toLocaleDateString('cs-CZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex items-start gap-4">
                <div className="p-3 bg-blue-900 text-white rounded-2xl shadow-xs">
                  <Home className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Děti v prostoru</div>
                  <div className="text-lg font-extrabold text-slate-900 mt-1">
                    {dashboard?.children?.length
                      ? dashboard.children.map((c: any) => displayChildName(c)).join(', ')
                      : 'Zatím žádné dítě'}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {dashboard?.children?.length
                      ? 'Podle záznamů v tomto prostoru.'
                      : 'Dítě přidáte ručně v záložce Děti nebo importem rozsudku/dohody.'}
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex items-start gap-4">
                <div className="p-3 bg-indigo-900 text-white rounded-2xl shadow-xs">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Nejbližší naplánované předání</div>
                  {dashboard?.upcomingHandovers?.length ? (
                    <>
                      <div className="text-lg font-extrabold text-slate-900 mt-1">
                        {new Date(dashboard.upcomingHandovers[0].scheduledAt).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {dashboard.upcomingHandovers[0].location || 'Místo není uvedené'}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="text-lg font-extrabold text-slate-900 mt-1">Žádné naplánované</div>
                      <p className="text-xs text-slate-600 mt-1">V prostoru není žádné budoucí předání se stavem „naplánováno“.</p>
                    </>
                  )}
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex items-start gap-4">
                <div className="p-3 bg-emerald-800 text-white rounded-2xl shadow-xs">
                  <DollarSign className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Výdaje čekající na schválení</div>
                  <div className="text-lg font-extrabold text-slate-900 mt-1">
                    {dashboard?.pendingExpenses?.length
                      ? `${dashboard.pendingExpenses.reduce((sum: number, e: any) => sum + (Number(e.amount) || 0), 0).toLocaleString('cs-CZ')} ${dashboard.pendingExpenses[0].currency || 'CZK'}`
                      : 'Žádné'}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {dashboard?.pendingExpenses?.length
                      ? `${dashboard.pendingExpenses.length} výdaj(ů) čeká na rozhodnutí druhého člena.`
                      : 'Žádný výdaj nečeká na schválení.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Indicators & Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-900" />
                Čekající žádosti a schválení
              </h3>
              {dashboard?.pendingRequests?.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">Žádné čekající žádosti.</p>
              ) : (
                <div className="space-y-3">
                  {dashboard?.pendingRequests?.map((req: any) => (
                    <div key={req.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-blue-900">{req.type}</div>
                        <p className="text-xs text-slate-700 mt-0.5">{req.details}</p>
                      </div>
                      <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-lg text-xs font-bold">Čeká</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-900" />
                Poslední zprávy v chatu
              </h3>
              {dashboard?.recentMessages?.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">Žádné zprávy.</p>
              ) : (
                <div className="space-y-3">
                  {dashboard?.recentMessages?.slice(0, 3).map((msg: any) => (
                    <div key={msg.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="font-bold text-slate-900">{msg.sender?.name || 'Uživatel'}</span>
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="text-xs text-slate-700">{msg.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
