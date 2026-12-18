import React from 'react';
import { Calendar, Clock, ArrowRight, FileText, BookOpen, GraduationCap, Stethoscope, Heart, ExternalLink, HelpCircle } from 'lucide-react';
import type { useCareHubPublicLanding } from './useCareHubPublicLanding';

interface CareHubClosingSectionsProps {
  currentUser: ReturnType<typeof useCareHubPublicLanding>['currentUser'];
  navigateTo: ReturnType<typeof useCareHubPublicLanding>['navigateTo'];
  handleCtaClick: ReturnType<typeof useCareHubPublicLanding>['handleCtaClick'];
}

export const CareHubClosingSections: React.FC<CareHubClosingSectionsProps> = ({ currentUser, navigateTo, handleCtaClick }: CareHubClosingSectionsProps) => {
  return (
    <>
      {/* KDY ŘEŠIT SITUACI S ODBORNÍKEM */}
      <div id="sec-odbornik" className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6 scroll-mt-6">
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-2.5">
            <HelpCircle className="w-7 h-7 text-blue-600" />
            🤝 Kdy řešit situaci s odborníkem
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Zvažte odbornou konzultaci, pokud se rodiče opakovaně nedokážou dohodnout, konflikt ovlivňuje dítě, vznikají opakované problémy při předávání nebo si rodiče nepředávají důležité informace.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <strong className="font-bold text-blue-900 block">Právník / Advokát</strong>
            <p className="text-slate-600">Právní otázky, příprava dohody o péči, návrh na soud a úprava výživného.</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <strong className="font-bold text-emerald-900 block">Pediatr</strong>
            <p className="text-slate-600">Zdravotní otázky, očkování, výživa, vývoj dítěte a posouzení zdravotních rizik.</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <strong className="font-bold text-purple-900 block">Psycholog / Mediátor</strong>
            <p className="text-slate-600">Psychická pohoda dítěte, zvládání emocí, rodinná mediace a komunikace rodičů.</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <strong className="font-bold text-amber-900 block">OSPOD / Úřad</strong>
            <p className="text-slate-600">Ochrana práv a zájmů dítěte, poradenství pro rodiče a zastupování před soudem.</p>
          </div>
        </div>
      </div>

      {/* ZDROJE A ODBORNÁ LITERATURA */}
      <div id="sec-zdroje" className="bg-slate-100 rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 scroll-mt-6">
        <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-slate-700" />
          📚 Použité zdroje a odborné reference
        </h2>
        <p className="text-xs text-slate-600">
          Tato stránka vychází z ověřených primárních zdrojů, doporučení zdravotnických orgánů a odborného výzkumu:
        </p>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700">
          <li className="p-3 bg-white rounded-xl border border-slate-200 space-y-0.5">
            <strong className="font-bold block text-slate-900">Ministerstvo zdravotnictví ČR (MZČR)</strong>
            <span className="text-[11px] text-slate-500 block">Oficiální zdravotnická doporučení a péče o matku a dítě.</span>
            <a href="https://www.mzcr.cz" target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold hover:underline inline-flex items-center gap-1">
              www.mzcr.cz <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-[10px] text-slate-400 block mt-0.5">Ověřeno: 09/2026</span>
          </li>
          <li className="p-3 bg-white rounded-xl border border-slate-200 space-y-0.5">
            <strong className="font-bold block text-slate-900">Národní zdravotnický informační portál (NZIP)</strong>
            <span className="text-[11px] text-slate-500 block">Garantované informace o vývoji a zdraví dítěte.</span>
            <a href="https://www.nzip.cz" target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold hover:underline inline-flex items-center gap-1">
              www.nzip.cz <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-[10px] text-slate-400 block mt-0.5">Ověřeno: 09/2026</span>
          </li>
          <li className="p-3 bg-white rounded-xl border border-slate-200 space-y-0.5">
            <strong className="font-bold block text-slate-900">Česká pediatrická společnost ČLS JEP (ČPS)</strong>
            <span className="text-[11px] text-slate-500 block">Standardy preventivních prohlídek a výživy dětí.</span>
            <a href="https://www.pediatrie.cz" target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold hover:underline inline-flex items-center gap-1">
              www.pediatrie.cz <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-[10px] text-slate-400 block mt-0.5">Ověřeno: 09/2026</span>
          </li>
          <li className="p-3 bg-white rounded-xl border border-slate-200 space-y-0.5">
            <strong className="font-bold block text-slate-900">Světová zdravotnická organizace (WHO) & ÚMPOD</strong>
            <span className="text-[11px] text-slate-500 block">Doporučení pro péči o kojence a mezinárodní práva dětí.</span>
            <a href="https://www.who.int" target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold hover:underline inline-flex items-center gap-1">
              www.who.int <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-[10px] text-slate-400 block mt-0.5">Ověřeno: 09/2026</span>
          </li>
          <li className="p-3 bg-white rounded-xl border border-slate-200 space-y-0.5">
            <strong className="font-bold block text-slate-900">Dr. Richard Warshak (2014)</strong>
            <span className="text-[11px] text-slate-500 block">Social Science and Parenting Plans for Young Children (Psychology, Public Policy, and Law).</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Ověřeno: Konsenzus 110 odborníků na dětský vývoj</span>
          </li>
          <li className="p-3 bg-white rounded-xl border border-slate-200 space-y-0.5">
            <strong className="font-bold block text-slate-900">Prof. William Fabricius & Prof. Go Woon Suh (2017)</strong>
            <span className="text-[11px] text-slate-500 block">Should Infants and Toddlers Have Frequent Overnight Stays With Fathers? (Developmental Psychology).</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Ověřeno: Dlouhodobý výzkum citové vazby k oběma rodičům</span>
          </li>
        </ul>
      </div>

      {/* CO NABÍZÍ DIGITÁLNÍ CARE HUB V APLIKACI */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            Co získáte v aplikaci Care Hub
          </h2>
          <p className="text-sm text-slate-600">
            V naší bezplatné privátní zóně máte k dispozici profesionální digitální nástroje pro správu plánu péče.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
            <Calendar className="w-8 h-8 text-blue-600" />
            <h3 className="font-bold text-slate-900">Interaktivní kalendář péče</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Generování rozvrhu na rok dopředu, podpora střídání sudý/lichý týden, státní svátky a export do Google Kalendáře.
            </p>
          </div>
          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
            <FileText className="w-8 h-8 text-indigo-600" />
            <h3 className="font-bold text-slate-900">Generátor dohody pro soud</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Automatický export hotového rodičovského plánu do PDF a Wordu s právními formulacemi akceptovanými opatrovnickými soudy.
            </p>
          </div>
          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
            <Clock className="w-8 h-8 text-emerald-600" />
            <h3 className="font-bold text-slate-900">Deník předávání & Lhůty</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Zaznamenávání přesných časů předání, evidence zpoždění či omluvenek pro případné doložení OSPODu.
            </p>
          </div>
        </div>

        <div className="pt-4 text-center print:hidden">
          <button
            onClick={handleCtaClick}
            className="px-8 py-4 rounded-2xl bg-blue-900 hover:bg-blue-800 text-white font-black text-base shadow-xl hover:shadow-2xl transition-all inline-flex items-center gap-3 cursor-pointer"
          >
            <span>{currentUser ? 'Otevřít můj Care Hub' : 'Chci vytvořit vlastní rodičovský plán zdarma'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* NAVAZUJÍCÍ STRÁNKY SEKCE MOJE DÍTĚ */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 space-y-6 shadow-md print:hidden">
        <div>
          <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider block mb-1">
            Kategorie Moje dítě
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-white">
            Navazující veřejné moduly
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Pokračujte na další specializované průvodce z kategorie Moje dítě.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => navigateTo('/psychologie')}
            className="p-4 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-2">
              <Heart className="w-5 h-5 text-indigo-400" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <strong className="text-sm font-bold block text-white">Psychologický vývoj</strong>
            <p className="text-[11px] text-slate-300 mt-0.5">Emoce dítěte, vývojové etapy a zvládání konfliktu.</p>
          </button>

          <button
            onClick={() => navigateTo('/skola')}
            className="p-4 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-2">
              <GraduationCap className="w-5 h-5 text-indigo-400" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <strong className="text-sm font-bold block text-white">Škola a kroužky</strong>
            <p className="text-[11px] text-slate-300 mt-0.5">Komunikace se školou, informace o prospěchu a volný čas.</p>
          </button>

          <button
            onClick={() => navigateTo('/zdravotni-pece')}
            className="p-4 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-2">
              <Stethoscope className="w-5 h-5 text-indigo-400" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <strong className="text-sm font-bold block text-white">Zdravotní péče</strong>
            <p className="text-[11px] text-slate-300 mt-0.5">Lékařská dokumentace, očkování a výběr pediatra.</p>
          </button>

          <button
            onClick={() => navigateTo('/studie/citova-vazba')}
            className="p-4 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-2">
              <BookOpen className="w-5 h-5 text-indigo-400" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <strong className="text-sm font-bold block text-white">Citová vazba & Studie</strong>
            <p className="text-[11px] text-slate-300 mt-0.5">Výzkumy a vědecké poznatky o attachmentu u dětí.</p>
          </button>
        </div>
      </div>
    </>
  );
};
