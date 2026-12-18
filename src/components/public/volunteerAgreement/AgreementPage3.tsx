import React from 'react';
import type { VolunteerAgreementState } from './useVolunteerAgreement';

export const AgreementPage3: React.FC<{ agreement: VolunteerAgreementState }> = ({ agreement }) => {
  const { activePage } = agreement;

  return (
    <>
          {/* ========================================================================= */}
          {/* STRANA 3/5 */}
          {/* ========================================================================= */}
          {(activePage === 'all' || activePage === 3) && (
            <div className="space-y-6 pt-2 border-b border-slate-200 pb-8 print:border-none">
              <div className="inline-block bg-slate-900 text-white text-xs font-mono font-bold px-3 py-1 rounded-md">
                STRANA 3/5
              </div>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XI. OCHRANA OSOBNÍCH ÚDAJŮ A PRAVIDLA GDPR
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník bere na vědomí, že při své činnosti může přijít do styku s osobními údaji uživatelů projektu Táta má právo / Synthesis OS.</li>
                  <li>Smluvní strany se zavazují respektovat zejména: Nařízení Evropského parlamentu a Rady (EU) 2016/679 (GDPR), zákon č. 110/2019 Sb., o zpracování osobních údajů, a další související právní předpisy ČR.</li>
                  <li>Dobrovolník potvrzuje, že si je vědom zvýšené citlivosti osobních údajů týkajících se: dětí, rodičovských vztahů, rodinných sporů, soudních řízení a sociální situace uživatelů.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XII. POVINNOSTI DOBROVOLNÍKA PŘI PRÁCI S OSOBNÍMI ÚDAJI
                </h2>
                <p className="text-xs font-bold">Dobrovolník se zavazuje:</p>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Zpracovávat osobní údaje pouze: pro účely projektu, v rozsahu nutném pro konkrétní úkol a podle pokynů Správce projektu.</li>
                  <li>Neprovádět žádné neoprávněné operace s údaji, zejména: kopírování databází, export uživatelských seznamů, ukládání dokumentů na osobní cloudová úložiště, zasílání citlivých materiálů prostřednictvím nechráněných kanálů.</li>
                  <li>Používat pouze schválené nástroje a systémy určené projektem.</li>
                  <li>Bezodkladně oznámit: ztrátu zařízení obsahujícího data, podezření na únik údajů, neoprávněný přístup nebo bezpečnostní incident.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XIII. PRAVIDLA PRO UCHOVÁVÁNÍ A MAZÁNÍ DAT
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník nesmí uchovávat kopie citlivých materiálů mimo prostředí schválené Správcem projektu.</li>
                  <li>Po skončení spolupráce je Dobrovolník povinen: odstranit pracovní kopie dokumentů, odhlásit se ze systémů projektu, vrátit poskytnuté materiály, odstranit přístupové údaje.</li>
                  <li>Na vyžádání Správce projektu Dobrovolník potvrdí splnění těchto povinností elektronickou formou.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XIV. BEZPEČNOSTNÍ PRAVIDLA SYSTÉMU SYNTHESIS OS
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Přístup do interních částí systému je poskytován pouze podle skutečné potřeby.</li>
                  <li>Dobrovolník nesmí: sdílet své přihlašovací údaje, umožnit přístup jiné osobě, obcházet bezpečnostní prvky, testovat bezpečnost systému bez povolení, provádět neautorizované změny.</li>
                  <li>Každý uživatel systému odpovídá za ochranu svého účtu.</li>
                  <li>Správce projektu je oprávněn: upravit oprávnění, dočasně pozastavit účet, odebrat přístup, pokud je to nutné k ochraně projektu nebo uživatelů.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XV. PRAVIDLA PRO VYUŽITÍ UMĚLÉ INTELIGENCE (AI)
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Projekt může využívat nástroje umělé inteligence jako podpůrný technologický prostředek.</li>
                  <li>Dobrovolník nesmí do veřejně dostupných AI nástrojů vkládat: osobní údaje uživatelů, neveřejné soudní dokumenty, interní komunikaci, zdrojový kód nebo bezpečnostní údaje, pokud k tomu nemá výslovné povolení Správce projektu.</li>
                  <li>Dobrovolník bere na vědomí, že: AI může vytvářet nepřesné informace, každý výstup musí být kontrolován člověkem, AI nenahrazuje odborný právní názor.</li>
                  <li>Při tvorbě obsahu pomocí AI odpovídá Dobrovolník za to, že výsledek nebude: porušovat práva třetích osob, obsahovat nepravdivá tvrzení, neoprávněně zasahovat do soukromí.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XVI. TECHNICKÉ DÍLO, ZDROJOVÝ KÓD A INFRASTRUKTURA
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník bere na vědomí, že technická infrastruktura projektu představuje interní know-how Správce projektu.</li>
                  <li>Za chráněné technické informace se považují zejména: zdrojové kódy, databázové návrhy, konfigurace serverů, API klíče, autentizační mechanismy, bezpečnostní postupy, interní dokumentace.</li>
                  <li>Dobrovolník nesmí: kopírovat celý systém, zveřejňovat části infrastruktury, využívat interní řešení mimo projekt bez souhlasu.</li>
                  <li>Toto ustanovení neomezuje obecné znalosti a zkušenosti, které Dobrovolník získal vlastní činností.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XVII. OZNAMOVACÍ POVINNOST
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Pokud Dobrovolník zjistí: bezpečnostní chybu, únik informací, neoprávněný přístup nebo možné porušení práv uživatelů, je povinen tuto skutečnost bez zbytečného odkladu oznámit Správci projektu.</li>
                  <li>Dobrovolník se zavazuje nezveřejňovat bezpečnostní chyby před jejich projednáním a případným odstraněním.</li>
                </ol>
              </section>
            </div>
          )}
    </>
  );
};
