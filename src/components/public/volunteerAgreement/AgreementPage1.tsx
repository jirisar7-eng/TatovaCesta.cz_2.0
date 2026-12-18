import React from 'react';
import { UserCheck, Award } from 'lucide-react';
import type { VolunteerAgreementState } from './useVolunteerAgreement';

export const AgreementPage1: React.FC<{ agreement: VolunteerAgreementState }> = ({ agreement }) => {
  const { activePage, volunteerName, birthDate, address, email, userId } = agreement;

  return (
    <>
          {/* ========================================================================= */}
          {/* STRANA 1/5 */}
          {/* ========================================================================= */}
          {(activePage === 'all' || activePage === 1) && (
            <div className="space-y-6 pt-2 border-b border-slate-200 pb-8 print:border-none">
              <div className="inline-block bg-slate-900 text-white text-xs font-mono font-bold px-3 py-1 rounded-md">
                STRANA 1/5
              </div>

              <section className="space-y-3">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  I. SMLUVNÍ STRANY
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                  <div className="space-y-1.5">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-blue-700" />
                      1. Zakladatel a správce projektu
                    </h3>
                    <p className="font-black text-slate-900 text-base">Jiří Šár</p>
                    <p><strong>Postavení:</strong> Zakladatel a správce nezávislého komunitního projektu: <strong>Táta má právo / Synthesis OS</strong></p>
                    <p><strong>Webový portál:</strong> www.tatavacesta.cz</p>
                    <p><strong>Kontaktní e-mail:</strong> info@tatavacesta.cz</p>
                    <p className="text-slate-500 italic pt-1">Dále jen: „Správce projektu“</p>
                  </div>

                  <div className="space-y-1.5 border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-6">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-blue-700" />
                      2. Dobrovolník
                    </h3>
                    <p><strong>Jméno a příjmení:</strong> <span className="font-bold text-blue-900 text-sm">{volunteerName || '________________________'}</span></p>
                    <p><strong>Datum narození:</strong> <span>{birthDate || '________________________'}</span></p>
                    <p><strong>Adresa:</strong> <span>{address || '________________________'}</span></p>
                    <p><strong>E-mail:</strong> <span>{email || '________________________'}</span></p>
                    <p><strong>Uživatelské ID:</strong> <span className="font-mono">{userId}</span></p>
                    <p className="text-slate-500 italic pt-1">Dále jen: „Dobrovolník“</p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 font-semibold italic text-center pt-1">
                  Správce projektu a Dobrovolník společně dále jen: „Smluvní strany“
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  II. ÚVODNÍ USTANOVENÍ A SMYSL SPOLUPRÁCE
                </h2>
                <ol className="list-decimal list-inside space-y-2 text-xs leading-relaxed">
                  <li>Tato dohoda upravuje podmínky dobrovolné spolupráce na projektu Táta má právo / Synthesis OS.</li>
                  <li>
                    Projekt představuje nezávislou občanskou iniciativu zaměřenou na:
                    <ul className="list-disc list-inside pl-4 mt-1 space-y-1 text-slate-700">
                      <li>poskytování informační podpory rodičům,</li>
                      <li>podporu aktivního rodičovství,</li>
                      <li>vzdělávání v oblasti rodičovských práv,</li>
                      <li>tvorbu odborných a vzdělávacích materiálů,</li>
                      <li>vývoj technologických nástrojů podporujících orientaci rodičů v náročných životních situacích.</li>
                    </ul>
                  </li>
                  <li>
                    Dobrovolník bere na vědomí, že hlavním principem projektu je:
                    <ul className="list-disc list-inside pl-4 mt-1 space-y-1 text-slate-700">
                      <li>ochrana nejlepšího zájmu dítěte,</li>
                      <li>respekt k oběma rodičům,</li>
                      <li>ochrana soukromí rodin,</li>
                      <li>poskytování ověřených a odpovědných informací.</li>
                    </ul>
                  </li>
                  <li>Projekt není: advokátní kanceláří, soudním orgánem, státní institucí ani poskytovatelem právních služeb.</li>
                  <li>Informace poskytované projektem nenahrazují individuální odbornou právní nebo psychologickou pomoc.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  III. CHARAKTER DOBROVOLNÉ SPOLUPRÁCE
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník potvrzuje, že do projektu vstupuje: z vlastní svobodné vůle, bez nátlaku, bez očekávání finanční odměny.</li>
                  <li>Činnost Dobrovolníka je vykonávána: bez nároku na mzdu, bez nároku na honorář, bez nároku na podíl na projektu, bez vzniku pracovního poměru.</li>
                  <li>Tato dohoda nezakládá: pracovní smlouvu, dohodu o provedení práce, dohodu o pracovní činnosti ani obchodní partnerství.</li>
                  <li>Dobrovolník nemá postavení zaměstnance ani zástupce projektu, pokud mu takové oprávnění nebude výslovně uděleno.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  IV. PŘEDMĚT DOBROVOLNICKÉ ČINNOSTI
                </h2>
                <p className="text-xs">Dobrovolník může podle svých schopností pomáhat zejména v těchto oblastech:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <strong className="block text-slate-900 font-bold mb-1">A) Obsah a vzdělávání</strong>
                    <p className="text-slate-600 text-[11px]">tvorba článků, korektury textů, překlady, rešerše odborných materiálů, tvorba vzdělávacích podkladů.</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <strong className="block text-slate-900 font-bold mb-1">B) Technologie</strong>
                    <p className="text-slate-600 text-[11px]">programování, testování funkcí, návrh uživatelského prostředí, správa technických částí, dokumentace systému.</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <strong className="block text-slate-900 font-bold mb-1">C) Komunita</strong>
                    <p className="text-slate-600 text-[11px]">moderace diskusí, pomoc uživatelům, návrhy zlepšení projektu.</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <strong className="block text-slate-900 font-bold mb-1">D) Výzkum a analýza</strong>
                    <p className="text-slate-600 text-[11px]">práce s veřejnými zdroji, analýza studií, tvorba anonymizovaných přehledů.</p>
                  </div>
                </div>
              </section>
            </div>
          )}
    </>
  );
};
