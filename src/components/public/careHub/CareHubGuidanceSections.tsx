import React from 'react';
import { CheckCircle2, ArrowRight, BookOpen, Stethoscope, Brain, School } from 'lucide-react';
import type { useCareHubPublicLanding } from './useCareHubPublicLanding';

interface CareHubGuidanceSectionsProps {
  navigateTo: ReturnType<typeof useCareHubPublicLanding>['navigateTo'];
}

export const CareHubGuidanceSections: React.FC<CareHubGuidanceSectionsProps> = ({ navigateTo }: CareHubGuidanceSectionsProps) => {
  return (
    <>
      {/* PŘEDÁVÁNÍ DÍTĚTE */}
      <div id="sec-predavani" className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6 scroll-mt-6">
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-2.5">
            <BookOpen className="w-7 h-7 text-indigo-600" />
            🔄 Předávání dítěte a komunikace
          </h2>
          <p className="text-sm text-slate-600">
            Předávání dítěte by mělo probíhat předvídatelně, věcně a bez přítomnosti konfliktů.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-2">
            <h3 className="font-extrabold text-indigo-950 text-sm">1. Informace</h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Zdravotní stav, užívané léky, jídlo, spánek, škola/školka, plánované kroužky a mimořádné události.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-2">
            <h3 className="font-extrabold text-blue-950 text-sm">2. Věci a výbava</h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Oblečení podle počasí, léky, zdravotní pomůcky (brýle, rovnátka), oblíbená hračka, školní aktovka a učebnice.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-purple-50/60 border border-purple-100 space-y-2">
            <h3 className="font-extrabold text-purple-950 text-sm">3. Komunikace</h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Stručně, věcně, bez výčitek a zásadně bez zapojování dítěte do sporů dospělých.
            </p>
          </div>
        </div>

        <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-2xl text-xs font-bold text-rose-950">
          «Předávání dítěte není vhodný okamžik pro řešení partnerského konfliktu.»
        </div>
      </div>

      {/* PSYCHICKÁ POHODA DÍTĚTE */}
      <div id="sec-psychika" className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6 scroll-mt-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-extrabold uppercase">
            <Brain className="w-4 h-4 text-purple-600" />
            <span>Emoční stabilita</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            🧠 Psychická pohoda dítěte
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Dítě potřebuje cítit, že má právo mít rádo obou rodičů bez pocitu viny či loajality k jednomu z nich.
          </p>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700">
          <li className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <span>Dítě nesmí být používáno jako prostředník pro předávání vzkazů ani peněz.</span>
          </li>
          <li className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <span>Nevyžadovat po dítěti volbu strany ani vyzvídání na poměry v druhé domácnosti.</span>
          </li>
          <li className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <span>Nepředávat dítěti informace o soudních sporech a partnerských konfliktech.</span>
          </li>
          <li className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <span>Zachovávat běžné uklidňovací rituály a všímat si dlouhodobých změn v chování.</span>
          </li>
        </ul>

        <div className="pt-2 print:hidden">
          <button
            onClick={() => navigateTo('/psychologie')}
            className="px-5 py-2.5 bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 font-bold text-xs rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <span>Chci lépe rozumět psychice dítěte → Psychologický vývoj & Emoce</span>
            <ArrowRight className="w-3.5 h-3.5 text-purple-600" />
          </button>
        </div>
      </div>

      {/* ZDRAVÍ A NEMOC */}
      <div id="sec-zdravi" className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6 scroll-mt-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold uppercase">
            <Stethoscope className="w-4 h-4 text-emerald-600" />
            <span>Zdravotní péče</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            🏥 Zdraví a nemoc dítěte
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Oba rodiče mají právo na kompletní informace o zdravotním stavu dítěte a povinnost si je vzájemně neprodleně sdělovat.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
            <strong className="font-bold text-slate-900 block">Informovanost a dokumentace:</strong>
            <p>Oba rodiče mají mít přístup k očkovacímu průkazu, průkazu pojištěnce, kontaktům na pediatra a zprávám ze specialistů.</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
            <strong className="font-bold text-slate-900 block">Péče v době nemoci:</strong>
            <p>Při běžném onemocnění (teplota, rýma) se rodiče předem dohodnou na podávání léků, návštěvě lékaře a případném OČR.</p>
          </div>
        </div>

        <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-900">
          «Zdravotní informace na této stránce nenahrazují pokyny lékaře ani zdravotnické služby.»
        </div>

        <div className="pt-2 print:hidden">
          <button
            onClick={() => navigateTo('/zdravotni-pece')}
            className="px-5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold text-xs rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <span>Lékařská péče, OČR & Dokumentace</span>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
          </button>
        </div>
      </div>

      {/* ŠKOLKA A REŽIM */}
      <div id="sec-skolka" className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6 scroll-mt-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold uppercase">
            <School className="w-4 h-4 text-amber-600" />
            <span>Předškolní a školní režim</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            🏫 Školka a každodenní režim
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Docházka do školky či školy vyžaduje úzkou koordinaci obou rodičů ohledně omluvenek, kroužků a vyzvedávání.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-700">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <strong className="font-bold text-slate-900 block">Vyzvedávání & Docházka</strong>
            <p>Oba rodiče jsou zapsáni v evidenčním listu školky jako osoby oprávněné kzvedávání dítěte.</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <strong className="font-bold text-slate-900 block">Školní informace</strong>
            <p>Oba rodiče mají mít přístup k elektronické žákovské knížce, aplikacím školky a pozvánkám na besídky.</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <strong className="font-bold text-slate-900 block">Kroužky a oblečení</strong>
            <p>Kroužky se plánují po vzájemné dohodě, náhradní oblečení se doplňuje průběžně do skříňky.</p>
          </div>
        </div>

        <div className="pt-2 print:hidden">
          <button
            onClick={() => navigateTo('/skola')}
            className="px-5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-xs rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <span>Škola, školka & Informovanost rodiče</span>
            <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
          </button>
        </div>
      </div>
    </>
  );
};
