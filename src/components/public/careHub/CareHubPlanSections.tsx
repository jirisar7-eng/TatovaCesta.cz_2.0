import React from 'react';
import { FileText, Baby, CheckSquare, Square } from 'lucide-react';
import type { useCareHubPublicLanding } from './useCareHubPublicLanding';

interface CareHubPlanSectionsProps {
  checklist: ReturnType<typeof useCareHubPublicLanding>['checklist'];
  checklistItems: ReturnType<typeof useCareHubPublicLanding>['checklistItems'];
  toggleCheckitem: ReturnType<typeof useCareHubPublicLanding>['toggleCheckitem'];
}

export const CareHubPlanSections: React.FC<CareHubPlanSectionsProps> = ({ checklist, checklistItems, toggleCheckitem }: CareHubPlanSectionsProps) => {
  return (
    <>
      {/* RODIČOVSKÝ PLÁN (PŘÍKLAD TABULKY) */}
      <div id="sec-plan" className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6 scroll-mt-6">
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-2.5">
            <FileText className="w-7 h-7 text-blue-600" />
            📋 Rodičovský plán — Příklady otázek k dohodě
          </h2>
          <p className="text-sm text-slate-600">
            Příklady otázek, které je vhodné v rodičovském plánu vyřešit.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-900 border-b border-slate-200">
                <th className="p-3 font-extrabold w-1/3">Oblast péče</th>
                <th className="p-3 font-extrabold">Klíčová otázka k ujasnění mezi rodiči</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              <tr>
                <td className="p-3 font-bold bg-slate-50">Běžná péče</td>
                <td className="p-3">Kdo a kdy o dítě běžně pečuje během týdne a víkendu?</td>
              </tr>
              <tr>
                <td className="p-3 font-bold bg-slate-50">Předávání</td>
                <td className="p-3">Kde, v kolik hodin a jakým způsobem předávání probíhá (předání ve školce vs. doma)?</td>
              </tr>
              <tr>
                <td className="p-3 font-bold bg-slate-50">Nemoc</td>
                <td className="p-3">Jak si rodiče neprodleně předají informace o teplotě, lécích a OČR?</td>
              </tr>
              <tr>
                <td className="p-3 font-bold bg-slate-50">Lékař</td>
                <td className="p-3">Kdo informuje druhého rodiče o termínech preventivních prohlídek a očkování?</td>
              </tr>
              <tr>
                <td className="p-3 font-bold bg-slate-50">Školka / Škola</td>
                <td className="p-3">Jak se sdílejí přístupy do školních aplikací a omlouvání docházky?</td>
              </tr>
              <tr>
                <td className="p-3 font-bold bg-slate-50">Svátky a prázdniny</td>
                <td className="p-3">Jak se střídají Vánoce, Velikonoce, jarní a letní prázdniny?</td>
              </tr>
              <tr>
                <td className="p-3 font-bold bg-slate-50">Mimořádné situace</td>
                <td className="p-3">Jakým způsobem se rodiče kontaktují v případě úrazu či náhlé hospitalizace?</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="text-xs text-slate-500 italic">
          «Příklad pro orientaci — nejde o závazný právní vzor.»
        </div>
      </div>

      {/* PÉČE PODLE VĚKU DÍTĚTE */}
      <div id="sec-vek" className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6 scroll-mt-6">
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-2.5">
            <Baby className="w-7 h-7 text-indigo-600" />
            👶 Doporučení podle věku dítěte
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Potřeby dítěte se s věkem výrazně proměňují. Formulace mají orientační charakter; vhodnost se může lišit u každého dítěte.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
            <span className="px-2.5 py-1 bg-rose-100 text-rose-800 font-extrabold text-xs rounded-lg inline-block">0–3 roky</span>
            <h3 className="font-bold text-slate-900 text-sm">Batolecí věk</h3>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
              <li>Může být užitečné zachovávat kratší intervaly bez rodiče.</li>
              <li>Důraz na bezpečí, krmení, spánek a stálost prostředí.</li>
              <li>Postupné zvykání na večerní a noční péči otce.</li>
            </ul>
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
            <span className="px-2.5 py-1 bg-blue-100 text-blue-800 font-extrabold text-xs rounded-lg inline-block">3–6 let</span>
            <h3 className="font-bold text-slate-900 text-sm">Předškolní věk</h3>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
              <li>Stabilní týdenní režim spojený s docházkou do školky.</li>
              <li>Zvládání přechodů mezi domácnostmi v klidu.</li>
              <li>Záleží na konkrétním dítěti a jeho rozvoji řeči a emocí.</li>
            </ul>
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
            <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 font-extrabold text-xs rounded-lg inline-block">6–11 let</span>
            <h3 className="font-bold text-slate-900 text-sm">Mladší školní věk</h3>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
              <li>Rostoucí samostatnost, škola, kroužky a kamarádi.</li>
              <li>Vhodné střídání po týdnech (7-7) či v pevných dnech (2-2-5-5).</li>
              <li>Oba rodiče aktivně sledují školní výsledky.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* PRAKTICKÝ CHECKLIST (INTERAKTIVNÍ LOCALSTORAGE) */}
      <div id="sec-checklist" className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 shadow-lg space-y-6 scroll-mt-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-2xl font-black flex items-center gap-2">
              <CheckSquare className="w-6 h-6 text-blue-400" />
              Praktický checklist předání dítěte
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Odškrtněte si položky při předání dítěte. Stav se ukládá ve vašem prohlížeči.
            </p>
          </div>
          <span className="text-[11px] text-slate-400 italic">
            «Stav checklistu se ukládá pouze ve vašem prohlížeči.»
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {checklistItems.map((item) => {
            const isChecked = !!checklist[item.id];
            return (
              <button
                key={item.id}
                onClick={() => toggleCheckitem(item.id)}
                className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                  isChecked
                    ? 'bg-blue-950/60 border-blue-500/50 text-blue-200'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {isChecked ? (
                  <CheckSquare className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                )}
                <span className={`text-xs ${isChecked ? 'line-through text-slate-400' : ''}`}>
                  {item.text}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
