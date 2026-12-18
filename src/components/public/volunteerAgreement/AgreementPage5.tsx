import React from 'react';
import { CheckCircle2, Award, Sparkles } from 'lucide-react';
import type { VolunteerAgreementState } from './useVolunteerAgreement';

export const AgreementPage5: React.FC<{ agreement: VolunteerAgreementState }> = ({ agreement }) => {
  const { activePage, contractId, timestamp, userId, volunteerName, birthDate, address, email, isSigned, auditHash } = agreement;

  return (
    <>
          {/* ========================================================================= */}
          {/* STRANA 5/5 */}
          {/* ========================================================================= */}
          {(activePage === 'all' || activePage === 5) && (
            <div className="space-y-6 pt-2 pb-4">
              <div className="inline-block bg-slate-900 text-white text-xs font-mono font-bold px-3 py-1 rounded-md">
                STRANA 5/5
              </div>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XXVI. ODPOVĚDNOST, NÁHRADA ŠKODY A SMLUVNÍ SANKCE
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník odpovídá za škodu způsobenou Správci projektu nebo třetím osobám v případě úmyslného porušení povinností mlčenlivosti, ochrany osobních údajů (GDPR) nebo zneužití získaných přístupových údajů a zdrojových kódů.</li>
                  <li>V případě hrubého porušení povinnosti mlčenlivosti (NDA) nebo neoprávněného předání citlivých dat třetím osobám je Správce projektu oprávněn okamžitě ukončit spolupráci a odebrat veškerá přístupová práva.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XXVII. ELEKTRONICKÁ SMLOUVA, AUDITNÍ STOPA A IDENTIFIKACE
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Tato dohoda je uzavírána v elektronické podobě v prostředí webového portálu Táta má právo / Synthesis OS.</li>
                  <li>
                    Právní závaznost a autentičnost je zajištěna elektronickou akceptací v uživatelském rozhraní s generováním unikatního ID smlouvy (<strong>{contractId}</strong>), zaznamenáním časového razítka (<strong>{timestamp}</strong>), IP adresy akceptanta a identifikátoru uživatele (<strong>{userId}</strong>).
                  </li>
                  <li>Smluvní strany výslovně prohlašují, že elektronická forma akceptace je plnohodnotnou náhradou písemné formy dle občanského zákoníku.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XXVIII. ŘEŠENÍ SPORŮ A ROZHODNÉ PRÁVO
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Tato dohoda a právní vztahy z ní vyplývající se řídí právním řádem České republiky.</li>
                  <li>Smluvní strany se zavazují řešit případné spory vnímané ze spolupráce přednostně smírnou cestou a věcným jednáním.</li>
                  <li>Není-li smírné řešení možné, jsou k řešení sporů příslušné věcně a místně příslušné soudy České republiky.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XXIX. ZÁVĚREČNÁ USTANOVENÍ A PROHLÁŠENÍ SOUHLASU
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník prohlašuje, že si tuto dohody ve všech 5 částech důkladně přečetl, porozuměl jejímu obsahu a bezvýhradně souhlasí se všemi jejími ustanoveními.</li>
                  <li>Správce projektu i Dobrovolník stvrzují, že tato dohoda vyjadřuje jejich pravou, svobodnou a vážnou vůli, na důkaz čehož připojují svou elektronickou akceptaci a podpisový protokol.</li>
                </ol>
              </section>

              {/* Official Signature Box */}
              <section className="pt-4 mt-6 border-t-2 border-slate-900 bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
                <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-blue-900" />
                  XXX. ELEKTRONICKÝ PODPIS, AKCEPTACE A AUDITNÍ PROTOKOL
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-mono">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                    <span className="text-[10px] uppercase text-slate-400 font-bold block">1. ZAKLADATEL A SPRÁVCE PROJEKTU</span>
                    <p className="font-bold text-slate-900 text-sm">Jiří Šár</p>
                    <p className="text-[11px] text-slate-600">Zakladatel a správce Táta má právo / Synthesis OS</p>
                    <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-emerald-800 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Platný systémový podpis (Verifikováno)</span>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                    <span className="text-[10px] uppercase text-slate-400 font-bold block">2. DOBROVOLNÍK</span>
                    <p className="font-bold text-blue-900 text-sm">{volunteerName || '________________________'}</p>
                    <p className="text-[11px] text-slate-600">Narozen/a: {birthDate || '___'}, Bydliště: {address || '___'}</p>
                    <p className="text-[11px] text-slate-600">E-mail: {email || '___'} (ID: {userId})</p>
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                      {isSigned ? (
                        <span className="text-emerald-800 font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Elektronicky akceptováno {timestamp}</span>
                        </span>
                      ) : (
                        <span className="text-amber-700 font-bold text-[11px] italic">
                          Čeká na elektronický podpis níže...
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Audit Trail Stamp */}
                <div className="bg-blue-950 text-white p-3.5 rounded-xl font-mono text-[11px] flex flex-col sm:flex-row items-center justify-between gap-2 border border-blue-800">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
                    <span>AUDITNÍ OTISK (SHA-256): <strong className="text-blue-300">{auditHash}</strong></span>
                  </div>
                  <span className="text-slate-400 text-[10px]">Synthesis OS Security Protocol v1.0</span>
                </div>
              </section>
            </div>
          )}
    </>
  );
};
