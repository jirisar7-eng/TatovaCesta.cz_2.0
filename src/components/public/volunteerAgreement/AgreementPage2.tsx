import React from 'react';
import { Lock } from 'lucide-react';
import type { VolunteerAgreementState } from './useVolunteerAgreement';

export const AgreementPage2: React.FC<{ agreement: VolunteerAgreementState }> = ({ agreement }) => {
  const { activePage } = agreement;

  return (
    <>
          {/* ========================================================================= */}
          {/* STRANA 2/5 */}
          {/* ========================================================================= */}
          {(activePage === 'all' || activePage === 2) && (
            <div className="space-y-6 pt-2 border-b border-slate-200 pb-8 print:border-none">
              <div className="inline-block bg-slate-900 text-white text-xs font-mono font-bold px-3 py-1 rounded-md">
                STRANA 2/5
              </div>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  V. POVINNOSTI DOBROVOLNÍKA
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník se zavazuje vykonávat svou činnost odpovědně, svědomitě a v souladu s účelem projektu.</li>
                  <li>
                    Dobrovolník je povinen zejména:
                    <ul className="list-none pl-4 space-y-1 text-slate-700 mt-1">
                      <li>a) jednat tak, aby nepoškodil dobré jméno projektu Táta má právo / Synthesis OS,</li>
                      <li>b) respektovat soukromí a důstojnost všech osob, které využívají služby projektu,</li>
                      <li>c) zachovávat nestranný a věcný přístup při práci s informacemi,</li>
                      <li>d) nepředstavovat své osobní názory jako oficiální stanovisko projektu,</li>
                      <li>e) používat získané informace výhradně pro účely schválené Správcem projektu,</li>
                      <li>f) bezodkladně oznámit Správci projektu jakékoliv bezpečnostní riziko, ztrátu přístupových údajů nebo podezření na neoprávněný přístup.</li>
                    </ul>
                  </li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  VI. ZÁKAZ ZNEUŽITÍ POSTAVENÍ DOBROVOLNÍKA
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>
                    Dobrovolník nesmí využít svou účast v projektu zejména k:
                    <ul className="list-disc list-inside pl-4 mt-1 space-y-1 text-slate-700">
                      <li>získávání osobních kontaktů uživatelů pro vlastní účely,</li>
                      <li>propagaci vlastních služeb bez souhlasu Správce projektu,</li>
                      <li>získávání finančního prospěchu z neveřejných informací,</li>
                      <li>ovlivňování uživatelů v jejich osobních nebo právních věcech,</li>
                      <li>poškozování projektu nebo jeho uživatelů.</li>
                    </ul>
                  </li>
                  <li>Dobrovolník bere na vědomí, že uživatelé projektu mohou být v obtížné životní situaci a vyžadují zvýšenou ochranu.</li>
                  <li>Dobrovolník nesmí vytvářet vztah závislosti, nátlaku nebo manipulace vůči osobám využívajícím projekt.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  VII. PRÁCE S PŘÍBĚHY RODIN A UŽIVATELŮ
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>
                    Dobrovolník bere na vědomí, že projekt může obsahovat: životní příběhy rodičů, zkušenosti z opatrovnických řízení, anonymizované soudní případy, komunikaci mezi uživateli a projektem, podklady vytvořené pro vzdělávací účely.
                  </li>
                  <li>
                    Tyto materiály mohou obsahovat velmi citlivé informace týkající se: rodinných vztahů, dětí, zdravotních nebo sociálních okolností, právních sporů.
                  </li>
                  <li>
                    Dobrovolník se zavazuje:
                    <ul className="list-none pl-4 mt-1 space-y-1 text-slate-700">
                      <li>a) nepokoušet se zjistit skutečnou identitu anonymizovaných osob,</li>
                      <li>b) nezveřejňovat žádné informace umožňující identifikaci konkrétní rodiny,</li>
                      <li>c) nesdílet materiály mimo schválené prostředí projektu,</li>
                      <li>d) nepoužívat příběhy uživatelů pro osobní prezentaci.</li>
                    </ul>
                  </li>
                </ol>
              </section>

              <section className="space-y-2 bg-blue-50/70 p-4 rounded-2xl border border-blue-200">
                <h2 className="text-base font-black text-blue-950 border-b border-blue-200 pb-1 flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-blue-700" />
                  VIII. MLČENLIVOST A OCHRANA DŮVĚRNÝCH INFORMACÍ (NDA)
                </h2>
                <p className="text-xs font-bold text-slate-900">1. Definice důvěrných informací</p>
                <p className="text-xs text-slate-700">
                  Za důvěrné informace se považují všechny neveřejné informace, ke kterým Dobrovolník získá přístup v souvislosti se spoluprací, zejména:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                  <div className="bg-white p-3 rounded-xl border border-blue-100">
                    <strong className="block font-bold text-slate-900 text-[11px] mb-1">Uživatelské informace:</strong>
                    <p className="text-slate-600 text-[10px]">osobní údaje uživatelů, příběhy rodičů, komunikace, dokumenty, anonymizované případy.</p>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-blue-100">
                    <strong className="block font-bold text-slate-900 text-[11px] mb-1">Technické informace:</strong>
                    <p className="text-slate-600 text-[10px]">zdrojové kódy, databázové struktury, API rozhraní, bezpečnostní nastavení, architektura Synthesis OS, algoritmy.</p>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-blue-100">
                    <strong className="block font-bold text-slate-900 text-[11px] mb-1">Strategické informace:</strong>
                    <p className="text-slate-600 text-[10px]">budoucí funkce, vývojové plány, interní analýzy, spolupráce a neveřejné projekty.</p>
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  IX. POVINNOST MLČENLIVOSTI
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník se zavazuje zachovávat přísnou mlčenlivost o všech důvěrných informacích.</li>
                  <li>Dobrovolník nesmí bez předchozího souhlasu Správce projektu: informace zveřejnit, předat třetí osobě, kopírovat ani využít mimo projekt.</li>
                  <li>Povinnost mlčenlivosti trvá po celou dobu spolupráce i po jejím ukončení.</li>
                  <li>Povinnost mlčenlivosti se vztahuje také na informace získané omylem nebo náhodným přístupem.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  X. VÝJIMKY Z MLČENLIVOSTI
                </h2>
                <p className="text-xs">Mlčenlivost se nevztahuje na informace, u kterých Dobrovolník prokáže, že:</p>
                <ul className="list-none pl-4 text-xs space-y-1 text-slate-700">
                  <li>a) byly veřejně dostupné bez jeho zavinění,</li>
                  <li>b) byly oprávněně známé před zahájením spolupráce,</li>
                  <li>c) jejich zveřejnění vyžaduje zákon nebo pravomocné rozhodnutí příslušného orgánu.</li>
                </ul>
                <p className="text-xs text-slate-600 italic">V takovém případě, pokud to právní předpis umožňuje, Dobrovolník předem informuje Správce projektu.</p>
              </section>
            </div>
          )}
    </>
  );
};
