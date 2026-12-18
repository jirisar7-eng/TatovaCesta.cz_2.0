import React from 'react';
import { Users, CheckCircle2, Layers } from 'lucide-react';
import type { useCareHubPublicLanding } from './useCareHubPublicLanding';

interface CareHubCareSetupSectionsProps {
  selectedModel: ReturnType<typeof useCareHubPublicLanding>['selectedModel'];
  setSelectedModel: ReturnType<typeof useCareHubPublicLanding>['setSelectedModel'];
  currentStats: ReturnType<typeof useCareHubPublicLanding>['currentStats'];
}

export const CareHubCareSetupSections: React.FC<CareHubCareSetupSectionsProps> = ({ selectedModel, setSelectedModel, currentStats }: CareHubCareSetupSectionsProps) => {
  return (
    <>
      {/* JAK NASTAVIT PÉČI */}
      <div id="sec-nastaveni" className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6 scroll-mt-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-extrabold uppercase">
            <Users className="w-4 h-4 text-blue-600" />
            <span>Kritéria rozhodování</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            👨👩👧 Jak nastavit péči o dítě
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Při nastavování péče je zásadní rozlišovat mezi <strong>potřebami dítěte</strong>, <strong>přáními rodičů</strong> a <strong>právním uspořádáním</strong>. Nejlepší rozvrh je ten, který odpovídá realitě dítěte.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="text-xs font-extrabold uppercase text-blue-600">1. Hledisko dítěte</span>
            <h3 className="font-bold text-slate-900 text-sm">Potřeby dítěte</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Věk, vývojová fáze, citová vazba k oběma rodičům, spánkové rituály, dosavadní způsob péče, zdravotní stav a potřeba pocitu bezpečí.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="text-xs font-extrabold uppercase text-indigo-600">2. Hledisko rodičů</span>
            <h3 className="font-bold text-slate-900 text-sm">Možnosti rodičů</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pracovní doba, směnnost, vzdálenost bydlišť, schopnost vzájemné komunikace a předávání informací bez zbytečných konfliktů.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="text-xs font-extrabold uppercase text-purple-600">3. Právní rámec</span>
            <h3 className="font-bold text-slate-900 text-sm">Rozhodnutí & Dohoda</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Dohoda schválená soudem nebo rozsudek o péči. Právní úprava poskytuje rámec, ale každodenní praxi tvoří rodiče společně.
            </p>
          </div>
        </div>

        {/* NEUTRÁLNÍ UPOZORNĚNÍ */}
        <div className="p-4 bg-slate-100 rounded-2xl border border-slate-300 text-xs text-slate-700 italic leading-relaxed">
          «Model péče není vhodné vybírat pouze podle věku dítěte. Stejný režim nemusí být vhodný pro každé dítě. Při neshodě rodičů může být vhodné konzultovat konkrétní situaci s odborníkem (dětský psycholog, mediátor) nebo právním zástupcem.»
        </div>
      </div>

      {/* MODELY PÉČE (INTERAKTIVNÍ TABY) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-2.5">
            <Layers className="w-7 h-7 text-blue-600" />
            Příklady modelů střídavé a společné péče
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Níže uvedené modely slouží jako <strong>příklady možného uspořádání péče</strong>, nikoli jako automaticky univerzální řešení pro každé dítě. Každý model je třeba přizpůsobit konkrétním okolnostem a věku.
          </p>
        </div>

        {/* Přepínače modelů */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:hidden">
          {[
            { id: '7-7', label: 'Týden / Týden (7-7)', tag: 'Zlatý standard' },
            { id: '2-2-3', label: 'Model 2-2-3', tag: 'Pro batolata' },
            { id: '2-2-5-5', label: 'Model 2-2-5-5', tag: 'Pevné dny' },
            { id: 'extended', label: 'Rozšířená péče', tag: 'Větší vzdálenost' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedModel(m.id as any)}
              className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer ${
                selectedModel === m.id
                  ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20 shadow-xs'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80 text-slate-700'
              }`}
            >
              <div className="text-xs font-semibold text-blue-600 mb-0.5">{m.tag}</div>
              <div className="text-sm font-bold text-slate-900">{m.label}</div>
            </button>
          ))}
        </div>

        {/* Detail vybraného modelu */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 text-xs font-bold rounded-lg mb-2">
                Orientační věk dítěte: {currentStats.ageSuitability}
              </span>
              <h3 className="text-xl font-bold text-slate-900">
                {selectedModel === '7-7' && 'Model 7 dní / 7 dní (střídání v pondělí ráno)'}
                {selectedModel === '2-2-3' && 'Model 2-2-3 (rotující krátké intervaly)'}
                {selectedModel === '2-2-5-5' && 'Model 2-2-5-5 (pevné dny v týdnu)'}
                {selectedModel === 'extended' && 'Model rozšířeného styku a asymetrické péče'}
              </h3>
            </div>
            <div className="flex items-center gap-6 bg-white px-5 py-3 rounded-xl border border-slate-200 shadow-2xs">
              <div className="text-center">
                <div className="text-xs text-slate-500 font-semibold uppercase">Péče otce</div>
                <div className="text-2xl font-black text-blue-600">{currentStats.fatherPercent} %</div>
              </div>
              <div className="w-px h-8 bg-slate-200" />
              <div className="text-center">
                <div className="text-xs text-slate-500 font-semibold uppercase">Péče matky</div>
                <div className="text-2xl font-black text-slate-700">{currentStats.motherPercent} %</div>
              </div>
            </div>
          </div>

          <p className="text-slate-700 text-sm leading-relaxed">
            {currentStats.description}
          </p>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Hlavní praktické výhody tohoto modelu:</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {currentStats.advantages.map((adv, i) => (
                <div key={i} className="flex items-start gap-2 bg-white p-3 rounded-xl border border-slate-200/80 text-xs text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>{adv}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
