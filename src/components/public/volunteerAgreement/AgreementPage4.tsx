import React from 'react';
import type { VolunteerAgreementState } from './useVolunteerAgreement';

export const AgreementPage4: React.FC<{ agreement: VolunteerAgreementState }> = ({ agreement }) => {
  const { activePage } = agreement;

  return (
    <>
          {/* ========================================================================= */}
          {/* STRANA 4/5 */}
          {/* ========================================================================= */}
          {(activePage === 'all' || activePage === 4) && (
            <div className="space-y-6 pt-2 border-b border-slate-200 pb-8 print:border-none">
              <div className="inline-block bg-slate-900 text-white text-xs font-mono font-bold px-3 py-1 rounded-md">
                STRANA 4/5
              </div>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XVIII. AUTORSKÁ DÍLA, VÝSTUPY A LICENČNÍ UJEDNÁNÍ
                </h2>
                <p className="text-xs font-bold">1. Definice výstupů</p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Pro účely této dohody se za výstupy považují veškeré výsledky činnosti Dobrovolníka vytvořené v přímé souvislosti s projektem Táta má právo / Synthesis OS, zejména: textové materiály, články, analýzy, překlady, grafické návrhy, fotografie, ilustrace, videa, databázové struktury, programový kód, dokumentace, metodiky, návrhy funkcí, vzdělávací materiály a další tvůrčí nebo technické výsledky.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XIX. POSKYTNUTÍ LICENCE K VÝSTUPŮM
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník poskytuje Správci projektu oprávnění k užití všech autorských děl vytvořených v rámci této spolupráce.</li>
                  <li>Licence je poskytována jako: výhradní, bezúplatná, časově neomezená a územně neomezená.</li>
                  <li>Licence zahrnuje zejména právo: dílo zveřejnit, zpřístupnit veřejnosti, upravovat, aktualizovat, spojovat s jinými díly, překládat, rozmnožovat, distribuovat, používat v digitální i tištěné podobě, začlenit do systému Synthesis OS.</li>
                  <li>Správce projektu je oprávněn využít dílo také v budoucích verzích projektu.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XX. ÚPRAVY A ROZVOJ VÝSTUPŮ
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník souhlasí, že vzhledem k dlouhodobému rozvoji projektu může být jeho výstup: změněn, doplněn, aktualizován, technicky upraven nebo propojen s jinými částmi systému.</li>
                  <li>Dobrovolník bere na vědomí, že projekt může být v budoucnu technologicky rozšířen nebo organizačně změněn.</li>
                  <li>Licence poskytnutá touto dohodou zůstává zachována i v případě: změny názvu projektu, vytvoření právnické osoby, převodu správy projektu nebo vytvoření nové technologické platformy.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XXI. AUTORSKÉ PROHLÁŠENÍ DOBROVOLNÍKA
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>
                    Dobrovolník prohlašuje, že:
                    <ul className="list-none pl-4 mt-1 space-y-1 text-slate-700">
                      <li>a) výstupy vytváří vlastní tvůrčí činností,</li>
                      <li>b) má právo poskytnout oprávnění k jejich užití,</li>
                      <li>c) nebude vědomě používat materiály porušující práva třetích osob.</li>
                    </ul>
                  </li>
                  <li>Pokud Dobrovolník použije materiály třetích stran, zavazuje se zajistit, aby jejich použití bylo v souladu s licenčními podmínkami.</li>
                  <li>Dobrovolník odpovídá za škodu způsobenou úmyslným porušením tohoto prohlášení.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XXII. UVÁDĚNÍ AUTORSTVÍ
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Smluvní strany se dohodly, že u jednotlivých výstupů může být způsob uvedení autora určen podle charakteru projektu.</li>
                  <li>Správce projektu může: uvést jméno autora, uvést týmovou spolupráci, zveřejnit dílo bez uvedení jména autora, pokud to odpovídá účelu projektu nebo technickému řešení.</li>
                  <li>Toto ustanovení neznamená vzdání se osobnostních práv autora podle autorského zákona.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XXIII. PUBLIKACE A VEŘEJNÉ VYSTUPOVÁNÍ
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Dobrovolník nesmí zveřejnit interní materiály projektu bez předchozího souhlasu Správce projektu.</li>
                  <li>Za veřejné zveřejnění se považuje zejména: zveřejnění na internetu, sociální sítě, média, diskusní fóra, veřejné prezentace.</li>
                  <li>Dobrovolník může uvádět svou účast na projektu pouze pravdivě a nesmí vytvářet dojem, že je zakladatelem projektu, zastupuje projekt nebo poskytuje oficiální stanoviska projektu, pokud k tomu nebyl pověřen.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XXIV. UKONČENÍ SPOLUPRÁCE
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-xs">
                  <li>Každá smluvní strana může spolupráci ukončit kdykoliv: elektronickým oznámením, e-mailem nebo prostřednictvím systému Synthesis OS.</li>
                  <li>Ukončení spolupráce nemá vliv na ustanovení, která mají podle své povahy trvat i nadále, zejména: mlčenlivost, ochranu osobních údajů, licenční oprávnění a ochranu know-how.</li>
                  <li>Po ukončení spolupráce může Správce projektu deaktivovat přístupy Dobrovolníka do interních systémů.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-black text-slate-900 border-b border-slate-200 pb-1">
                  XXV. POVINNOSTI PO UKONČENÍ SPOLUPRÁCE
                </h2>
                <p className="text-xs font-bold">Dobrovolník je povinen:</p>
                <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700">
                  <li>přestat používat interní přístupy projektu,</li>
                  <li>neuchovávat neveřejné materiály,</li>
                  <li>odstranit pracovní kopie citlivých dokumentů,</li>
                  <li>zachovat mlčenlivost i po skončení spolupráce,</li>
                  <li>předat rozpracované výstupy podle pokynů Správce projektu.</li>
                </ol>
              </section>
            </div>
          )}
    </>
  );
};
