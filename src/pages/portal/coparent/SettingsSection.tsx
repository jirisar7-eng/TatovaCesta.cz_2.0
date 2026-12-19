import React, { useState } from 'react';
import { Settings, ShieldCheck, AlertTriangle, ShieldAlert, Plus, Copy, Check } from 'lucide-react';
import type { CoParentState } from './useCoParent';
import { displayChildName } from '../../../services/coparent/childName';


const ROLE_LABELS: Record<string, string> = {
  PARENT: 'Rodič', FATHER: 'Otec', MOTHER: 'Matka', MEDIATOR: 'Mediátor', LAWYER: 'Advokát',
};

export const SettingsSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null);
  const copyInviteCode = async (inv: any) => {
    if (!inv?.code) return;
    try {
      await navigator.clipboard.writeText(inv.code);
      setCopiedInviteId(inv.id);
      setTimeout(() => setCopiedInviteId(null), 3000);
    } catch { /* kód jde označit a zkopírovat ručně (select-all) */ }
  };
  const { activeTab, space, dashboard, setShowInviteModal, pairCodeInput, setPairCodeInput, members, handleAcceptInvite, handleConflictModeChange, conflictMode, spaces, switchSpace, handleRevokeInvite, handleRemoveMember, handleResendInvite, inviteResult, setInviteResult } = cp;
  return (
    <>
      {/* TAB 14: SETTINGS */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-blue-900" />
                  Spolurodičovské propojení & Pozvánky
                </h2>
                <p className="text-xs text-slate-600 mt-1">Pozvěte druhého rodiče nebo propojte svůj účet pomocí párovacího kódu.</p>
              </div>
              <button
                onClick={() => setShowInviteModal(true)}
                className="px-4 py-2.5 bg-blue-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-md hover:bg-blue-800"
              >
                <Plus className="w-4 h-4" />
                Pozvat spolurodiče
              </button>
            </div>

            {/* Connection Status & Members List */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Stav propojení prostoru</span>
                {(() => {
                  const count = dashboard?.members?.length ?? members.length ?? 0;
                  return (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${count > 1 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      <span className={`w-2 h-2 rounded-full ${count > 1 ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                      {count > 1 ? `Propojeno (${count} členové)` : 'Zatím jste v prostoru sami'}
                    </span>
                  );
                })()}
              </div>

              <div className="space-y-2">
                {(dashboard?.members || members)?.map((m: any) => (
                  <div key={m.id || m.userId} className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-900 font-bold flex items-center justify-center text-xs">
                        {m.user?.name?.[0] || 'R'}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{m.user?.name || 'Rodič'}</div>
                        <div className="text-2xs text-slate-500">{m.user?.email || 'Neznámý e-mail'}</div>
                      </div>
                    </div>
                    <span className="flex items-center gap-2">
                      <span className="px-2.5 py-1 bg-blue-50 text-blue-900 rounded-lg text-2xs font-bold">
                        {ROLE_LABELS[m.role] || 'Rodič'}{m.userId === space?.ownerId ? ' · vlastník' : ''}
                      </span>
                      {m.userId !== space?.ownerId && (
                        <button
                          onClick={() => handleRemoveMember(m.userId, m.user?.name || 'Rodič')}
                          className="min-h-[44px] px-3 py-2 bg-white text-rose-700 border border-rose-300 rounded-lg text-sm font-bold cursor-pointer hover:bg-rose-50"
                        >
                          Odebrat
                        </button>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>


            {/* Přepínač prostorů — když má rodič vlastní i sdílený prostor */}
            {spaces.length > 1 && (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Vaše prostory</h3>
                <p className="text-sm text-slate-600">
                  Máte více prostorů. Sdílený prostor s oběma rodiči je označený — obsah se sdílí jen v něm.
                </p>
                <div className="space-y-2">
                  {spaces.map((sp: any) => (
                    <button
                      key={sp.id}
                      onClick={() => switchSpace(sp.id)}
                      className={`w-full min-h-[44px] text-left p-3 rounded-xl border text-sm cursor-pointer ${sp.id === space?.id ? 'border-blue-900 bg-blue-50 font-bold text-blue-900' : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'}`}
                    >
                      {sp.title} — {sp.shared ? `sdílený (${sp.memberCount} členové)` : 'jen vy'}
                      {sp.children?.length ? ` · ${sp.children.map((c: any) => displayChildName(c)).join(', ')}` : ''}
                      {sp.id === space?.id ? ' · právě otevřený' : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Čekající pozvánky */}
            {(dashboard?.pendingInvites?.length || 0) > 0 && (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                <h3 className="text-sm font-bold text-amber-900">Pozvánky čekající na přijetí</h3>
                {dashboard.pendingInvites.map((inv: any) => (
                  <div key={inv.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white rounded-xl border border-amber-200 p-3">
                    <div className="text-sm text-slate-800">
                      <span className="font-bold">{inv.email}</span>
                      {' '}({ROLE_LABELS[inv.role] || 'Rodič'}) · platí do {new Date(inv.expiresAt).toLocaleString('cs-CZ')}
                      {inv.code && (
                        <span className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-sm text-slate-600">Kód pozvánky:</span>
                          <code className="font-mono font-bold tracking-wider text-blue-900 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1 select-all">{inv.code}</code>
                          <button
                            type="button"
                            onClick={() => copyInviteCode(inv)}
                            className="min-h-[44px] px-3 py-2 bg-white text-blue-900 border border-blue-300 rounded-lg text-sm font-bold cursor-pointer hover:bg-blue-50 inline-flex items-center gap-1.5"
                          >
                            {copiedInviteId === inv.id
                              ? <><Check className="w-4 h-4 text-emerald-600" /> Zkopírováno</>
                              : <><Copy className="w-4 h-4" /> Kopírovat kód</>}
                          </button>
                        </span>
                      )}
                    </div>
                    <span className="flex flex-wrap gap-2 shrink-0">
                      <button
                        onClick={() => handleResendInvite(inv.id)}
                        className="min-h-[44px] px-4 py-2 bg-blue-900 text-white rounded-xl text-sm font-bold cursor-pointer hover:bg-blue-800"
                      >
                        Znovu poslat / nový kód
                      </button>
                      <button
                        onClick={() => handleRevokeInvite(inv.id)}
                        className="min-h-[44px] px-4 py-2 bg-white text-rose-700 border border-rose-300 rounded-xl text-sm font-bold cursor-pointer hover:bg-rose-50"
                      >
                        Zneplatnit
                      </button>
                    </span>
                  </div>
                ))}
                <p className="text-sm text-amber-800">Pozvánku posíláme pozvanému e-mailem; kód tu vidíte jako zálohu, kdyby e-mail nedorazil. Kód a čekající pozvánky vidí a spravuje jen rodič (ne mediátor/advokát) a přijmout ho může jen účet s pozvaným e-mailem (platí i propojený Google/Microsoft). Tlačítko „Znovu poslat / nový kód“ starý kód zneplatní, vydá nový a pošle ho e-mailem.</p>
                {inviteResult?.code && (
                  <div className="bg-white rounded-xl border border-emerald-300 p-4 space-y-3 text-center">
                    <div className="text-sm font-bold text-slate-700">Nový párovací kód pro {inviteResult.invite?.email}</div>
                    <div className="text-3xl font-extrabold font-mono tracking-widest text-blue-900 bg-slate-50 py-3 px-6 rounded-xl border border-slate-300 inline-block select-all">
                      {inviteResult.code}
                    </div>
                    <p className="text-sm text-slate-700">
                      {inviteResult.emailSent
                        ? 'Pozvánka s tímto kódem byla odeslána e-mailem. Platnost je 48 hodin.'
                        : 'E-mail se nepodařilo odeslat (odesílání e-mailů není na serveru nastavené, nebo odeslání selhalo). Kód zkopírujte a předejte pozvanému sami. Platnost je 48 hodin.'}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <button
                        onClick={() => copyInviteCode({ id: 'resent', code: inviteResult.code })}
                        className="min-h-[44px] px-5 py-2 bg-blue-900 text-white rounded-xl text-sm font-bold cursor-pointer hover:bg-blue-800"
                      >
                        {copiedInviteId === 'resent' ? 'Zkopírováno' : 'Kopírovat kód'}
                      </button>
                      <button
                        onClick={() => setInviteResult(null)}
                        className="min-h-[44px] px-5 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-bold cursor-pointer hover:bg-slate-200"
                      >
                        Skrýt kód
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Form for entering code */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Máte párovací kód od druhého rodiče?</h3>
              <p className="text-xs text-slate-600">Zadejte kód z pozvánky (ve tvaru CP- a 12 znaků). Pozvánku může přijmout jen účet s e-mailem, na který byla vytvořena.</p>
              <form onSubmit={handleAcceptInvite} className="flex gap-2 max-w-md">
                <input
                  type="text"
                  placeholder="Vložit kód (CP-…)"
                  value={pairCodeInput}
                  onChange={(e) => setPairCodeInput(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-900 text-white rounded-xl text-xs font-bold cursor-pointer hover:bg-indigo-800"
                >
                  Propojit účty
                </button>
              </form>
            </div>

            {/* Security Notice */}
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-blue-900">BEZPEČNOST & OCHRANA SOUKROMÍ</h4>
                <p className="text-2xs text-blue-800 mt-0.5">
                  Přijetí pozvánky udělí přístup ke sdíleným datům tohoto prostoru (kalendář, výdaje, zprávy o dětech, dohody a export záznamů). K vaší osobní případové složce ani soukromým dokumentům mimo tento prostor pozvánka přístup nedává.
                </p>
              </div>
            </div>
          </div>

          {/* Conflict Mode Settings */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Settings className="w-5 h-5 text-blue-900" />
              Nastavení prostoru & Režim konfliktu
            </h2>
            <p className="text-xs text-slate-600">Zde můžete přepínat mezi režimy komunikace podle stupně dohody rodičů.</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
              <button
                onClick={() => handleConflictModeChange('COOPERATION')}
                className={`p-5 rounded-2xl border text-left cursor-pointer transition-all ${
                  conflictMode === 'COOPERATION' ? 'border-emerald-500 bg-emerald-50 shadow-sm' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-emerald-700 font-bold text-sm flex items-center gap-2 mb-1">
                  <ShieldCheck className="w-4 h-4" />
                  🟢 Spolupracujeme
                </div>
                <p className="text-xs text-slate-600">Volná komunikace, kalendář a běžná koordinace bez omezování.</p>
              </button>

              <button
                onClick={() => handleConflictModeChange('DISAGREEMENT')}
                className={`p-5 rounded-2xl border text-left cursor-pointer transition-all ${
                  conflictMode === 'DISAGREEMENT' ? 'border-amber-500 bg-amber-50 shadow-sm' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-amber-700 font-bold text-sm flex items-center gap-2 mb-1">
                  <AlertTriangle className="w-4 h-4" />
                  🟡 Máme neshody
                </div>
                <p className="text-xs text-slate-600">Důraz na strukturované schvalování výdajů a termínů.</p>
              </button>

              <button
                onClick={() => handleConflictModeChange('HIGH_CONFLICT')}
                className={`p-5 rounded-2xl border text-left cursor-pointer transition-all ${
                  conflictMode === 'HIGH_CONFLICT' ? 'border-rose-500 bg-rose-50 shadow-sm' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-rose-700 font-bold text-sm flex items-center gap-2 mb-1">
                  <ShieldAlert className="w-4 h-4" />
                  🔴 Vysoký konflikt
                </div>
                <p className="text-xs text-slate-600">Vypnut přímý chat, veškerá komunikace probíhá přes auditované žádosti.</p>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
