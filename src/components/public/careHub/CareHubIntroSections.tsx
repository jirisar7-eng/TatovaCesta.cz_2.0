import React from 'react';
import { ShieldCheck, ArrowRight, Sparkles, Scale, HeartHandshake, Compass, Printer, ArrowLeft, AlertTriangle } from 'lucide-react';
import type { useCareHubPublicLanding } from './useCareHubPublicLanding';

interface CareHubIntroSectionsProps {
  currentUser: ReturnType<typeof useCareHubPublicLanding>['currentUser'];
  navigateTo: ReturnType<typeof useCareHubPublicLanding>['navigateTo'];
  handleCtaClick: ReturnType<typeof useCareHubPublicLanding>['handleCtaClick'];
  handlePrint: ReturnType<typeof useCareHubPublicLanding>['handlePrint'];
  scrollToSection: ReturnType<typeof useCareHubPublicLanding>['scrollToSection'];
}

export const CareHubIntroSections: React.FC<CareHubIntroSectionsProps> = ({ currentUser, navigateTo, handleCtaClick, handlePrint, scrollToSection }: CareHubIntroSectionsProps) => {
  return (
    <>
      {/* TOP NAV & PRINT BAR */}
      <div className="flex items-center justify-between gap-4 print:hidden border-b border-slate-200 pb-4">
        <button
          onClick={() => navigateTo('/psychologie')}
          className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
          <span>Zpět na Moje dítě</span>
        </button>

        <button
          onClick={handlePrint}
          className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-xl border border-slate-300 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          title="Vytisknout tuto stránku nebo uložit do PDF"
        >
          <Printer className="w-3.5 h-3.5 text-slate-600" />
          <span>Vytisknout / PDF</span>
        </button>
      </div>

      {/* ODBORNÉ A ETICKÉ VYMEZENÍ */}
      <div className="bg-amber-50 border-l-4 border-amber-500 p-4 sm:p-5 rounded-r-2xl shadow-2xs flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 space-y-1">
          <strong className="font-extrabold text-amber-950">Odborné a etické vymezení:</strong>
          <p className="text-amber-800 leading-relaxed">
            Tato stránka poskytuje obecné informační a vzdělávací informace. Nenahrazuje individuální zdravotní péči, psychologickou pomoc ani právní zastoupení. Potřeby každého dítěte jsou individuální. Pokud jde o akutní ohrožení zdraví nebo bezpečí dítěte, kontaktujte příslušnou odbornou službu. Stránka neposkytuje diagnózu, neposuzuje psychický stav dítěte ani rodiče a neurčuje, který rodič je „lepší“.
          </p>
        </div>
      </div>

      {/* HERO SECTION */}
      <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 rounded-3xl text-white p-8 sm:p-12 shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Metodické centrum péče o dítě
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Péče o novorozence a malé děti
          </h1>
          <p className="text-lg sm:text-xl text-blue-200 font-semibold">
            Praktický průvodce péčí, předáváním dítěte a spoluprací rodičů
          </p>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Péče o malé dítě se mění podle jeho věku, zdravotního stavu, potřeb a rodinné situace. Tato stránka nabízí praktické informace pro rodiče, kteří chtějí nastavit péči předvídatelně a s ohledem na potřeby dítěte. Nejde o univerzální návod ani právní doporučení.
          </p>
          <div className="flex flex-wrap gap-4 pt-2 print:hidden">
            <button
              onClick={handleCtaClick}
              className="px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg hover:shadow-blue-500/25 transition-all flex items-center gap-2 cursor-pointer"
            >
              <span>{currentUser ? 'Otevřít můj Care Hub' : 'Chci vytvořit vlastní rodičovský plán'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigateTo('/kalkulacka-vyzivneho')}
              className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <Scale className="w-4 h-4 text-blue-400" />
              <span>Kalkulačka výživného</span>
            </button>
          </div>
        </div>
      </div>

      {/* RYCHLÁ ORIENTACE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 print:hidden">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-blue-600" /> Rychlá orientace na stránce:
        </h2>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'sec-bezpeci', label: '🛡 Bezpečí', bg: 'hover:bg-slate-100' },
            { id: 'sec-novorozenec', label: '🍼 Novorozenec (0–1 rok)', bg: 'hover:bg-rose-50 hover:text-rose-700' },
            { id: 'sec-nastaveni', label: '👨👩👧 Jak nastavit péči', bg: 'hover:bg-blue-50 hover:text-blue-700' },
            { id: 'sec-predavani', label: '🔄 Předávání', bg: 'hover:bg-indigo-50 hover:text-indigo-700' },
            { id: 'sec-psychika', label: '🧠 Psychika dítěte', bg: 'hover:bg-purple-50 hover:text-purple-700' },
            { id: 'sec-zdravi', label: '🏥 Zdraví a nemoc', bg: 'hover:bg-emerald-50 hover:text-emerald-700' },
            { id: 'sec-skolka', label: '🏫 Školka a režim', bg: 'hover:bg-amber-50 hover:text-amber-700' },
            { id: 'sec-plan', label: '📋 Rodičovský plán', bg: 'hover:bg-slate-100' },
            { id: 'sec-vek', label: '👶 Podle věku', bg: 'hover:bg-slate-100' },
            { id: 'sec-checklist', label: '✅ Checklist', bg: 'hover:bg-slate-100' },
            { id: 'sec-odbornik', label: '🤝 Odborná pomoc', bg: 'hover:bg-slate-100' },
            { id: 'sec-zdroje', label: '📚 Zdroje & Výzkumy', bg: 'hover:bg-slate-100' },
          ].map((nav) => (
            <button
              key={nav.id}
              onClick={() => scrollToSection(nav.id)}
              className={`px-3 py-1.5 bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-all cursor-pointer ${nav.bg}`}
            >
              {nav.label}
            </button>
          ))}
        </div>
      </div>

      {/* PROČ JE BEZPEČÍ A PLÁN KLÍČOVÝ */}
      <div id="sec-bezpeci" className="grid grid-cols-1 md:grid-cols-3 gap-6 scroll-mt-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">1. Právní jistota a dohoda</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Soudy i OSPOD preferují dohodu rodičů. Pokud soudu předložíte detailní a funkční plán péče zohledňující věk dítěte, výrazně zvyšujete šanci na bezproblémové schválení péče bez zbytečných opatrovnických sporů.
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">2. Klid a stabilita pro dítě</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Dítě potřebuje vědět, kdo o něj pečuje a jaký má denní rytmus. Předvídatelný harmonogram odstraňuje úzkost a umožňuje dítěti zachovat si bezpečný vztah s oběma rodiči.
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Compass className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">3. Eliminace třecích ploch</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Jasná pravidla předávání informací o zdraví, krmení, spánku, kroužcích a školce předcházejí každodenním nedorozuměním a zbytečným konfrontacím mezi rodiči.
          </p>
        </div>
      </div>
    </>
  );
};
