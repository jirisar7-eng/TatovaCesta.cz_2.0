import React, { useState, useEffect } from 'react';
import { SeoHead } from '../../SeoHead';
import {
  ArrowLeft,
  Stethoscope,
  Scale,
  FileText,
  MessageSquare,
  Activity,
  Thermometer,
  Briefcase,
  Share2,
  CheckSquare,
  Users,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Printer,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Building2,
  Clock,
  HeartPulse,
  Info
} from 'lucide-react';
import { SubpageProps, SubpageHeader, SubpageFooter, FaqAccordion } from './shared';

export const PravaRodiceSubpage: React.FC<SubpageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-8 pt-4 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
      <SeoHead
        title="Práva rodiče ve zdravotní péči o dítě"
        description="Detailní průvodce rodičovskou odpovědností, rozhodováním o zdravotní péči (§ 858 a § 876 o.z.) a přítomností u vyšetření."
        canonicalPath="/zdravotni-pece/prava-rodice"
      />

      <SubpageHeader
        title="Práva rodiče ve zdravotní péči"
        badge="Práva rodiče"
        description="Detailní výklad rodičovské odpovědnosti, přístupu k informacím o zdraví dítěte a rozhodování o běžné vs. závažné zdravotní péči."
        icon={<Scale className="w-4 h-4 text-teal-400" />}
        onNavigate={onNavigate}
      />

      {/* Anchor Navigation */}
      <div className="bg-slate-100 p-4 rounded-2xl flex flex-wrap gap-2 text-xs font-semibold print:hidden">
        <span className="text-slate-500 flex items-center gap-1"><Info className="w-3.5 h-3.5" /> Obsah stránky:</span>
        <a href="#odpovednost" className="text-teal-700 hover:underline bg-white px-2.5 py-1 rounded-lg border border-slate-200">Rodičovská odpovědnost</a>
        <a href="#rozsah" className="text-teal-700 hover:underline bg-white px-2.5 py-1 rounded-lg border border-slate-200">Běžná vs. Závažná péče</a>
        <a href="#vysetreni" className="text-teal-700 hover:underline bg-white px-2.5 py-1 rounded-lg border border-slate-200">Přítomnost u vyšetření</a>
        <a href="#neshody" className="text-teal-700 hover:underline bg-white px-2.5 py-1 rounded-lg border border-slate-200">Řešení neshod</a>
      </div>

      {/* Section 1: Rodičovská odpovědnost */}
      <section id="odpovednost" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Scale className="w-5 h-5 text-teal-600" /> Rodičovská odpovědnost (§ 858 a násl. o.z.)
        </h2>
        <div className="text-sm text-slate-700 space-y-3 leading-relaxed">
          <p>
            Rodičovská odpovědnost zahrnuje povinnosti a práva rodičů, která spočívají v péči o dítě, zahrnující zejména péči o jeho zdraví, jeho tělesný, citový, rozumový a mravní vývoj.
          </p>
          <div className="bg-teal-50 p-4 rounded-xl border border-teal-200 font-medium text-teal-900 text-xs sm:text-sm">
            <strong>Klíčová právní zásada:</strong> Rodičovská odpovědnost náleží oběma rodičům rovnocenně, a to i po rozvodu či rozchodu. Trvání rodičovské odpovědnosti nezávisí na tom, komu bylo dítě svěřeno do péče, pokud soud jednoho z rodičů této odpovědnosti výslovně nezbavil nebo jí neomezil (§ 865 odst. 1 občanského zákoníku).
          </div>
        </div>
      </section>

      {/* Section 2: Běžná vs. Závažná péče */}
      <section id="rozsah" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-teal-600" /> Běžná vs. Závažná zdravotní péče
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-2">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600" /> Běžná zdravotní péče (§ 876 o.z.)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Při běžných záležitostech zastupuje dítě kterýkoliv z rodičů samostatně. Má se za to, že druhý rodič s jeho jednáním souhlasí.
            </p>
            <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1 pt-2">
              <li>Ošetření běžné virózy, rýmy či odřeniny</li>
              <li>Pravidelné preventivní prohlídky u pediatra</li>
              <li>Standardní povinné očkování podle kalendáře</li>
              <li>Běžná zubní hygiena a preventivní prohlídky</li>
            </ul>
          </div>

          <div className="bg-amber-50/70 p-5 rounded-xl border border-amber-200 space-y-2">
            <h3 className="font-bold text-amber-950 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Závažná zdravotní péče (§ 877 o.z.)
            </h3>
            <p className="text-xs text-amber-900 leading-relaxed">
              Jde-li o záležitost, která je pro dítě významná, je nutný souhlas obou rodičů. V případě neshody rozhodne na návrh jednoho z rodičů soud.
            </p>
            <ul className="list-disc pl-4 text-xs text-amber-900 space-y-1 pt-2">
              <li>Plánovaný operační zákrok s trvalým či významným rizikem</li>
              <li>Nahrnutá nepovinná očkování či experimentální léčba</li>
              <li>Dlouhodobá psychiatrická či psychoterapeutická péče</li>
              <li>Změna ošetřujícího pediatra či dětského specialisty</li>
            </ul>
          </div>
        </div>

        <div className="bg-slate-900 text-white p-4 rounded-xl text-xs leading-relaxed space-y-1">
          <strong className="text-teal-400 block">Akutní neodkladná péče (§ 38 zákona č. 372/2011 Sb.):</strong>
          <p className="text-slate-300">
            Při akutním ohrožení života nebo zdraví dítěte poskytne lékař neodkladnou péči okamžitě. Souhlas rodičů se v takových případech nečeká a zdravotnický zásah nelze odkládat.
          </p>
        </div>
      </section>

      {/* Section 3: Přítomnost u vyšetření */}
      <section id="vysetreni" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-teal-600" /> Přítomnost rodiče u vyšetření a hospitalizace
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          Podle § 28 odst. 3 písm. e) zákona č. 372/2011 Sb., o zdravotních službách, má nezletilý pacient právo na nepřetržitou přítomnost zákonného zástupce, pokud to není v rozporu s jinými právními předpisy nebo to nenaruší poskytování zdravotních služeb.
        </p>
        <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1.5">
          <li>Rodič má právo doprovázet dítě na ordinace, odběry i preventivní prohlídky.</li>
          <li>Při hospitalizaci má rodič právo na pobyt s dítětem na lůžkovém oddělení (v závislosti na kapacitě nemocnice a věku dítěte).</li>
          <li>Lékař či nemocnice nemohou rodiči zakázat přítomnost u dítěte bez věcného a zákonem odůvodněného rizika.</li>
        </ul>
      </section>

      {/* Model Example */}
      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-300 space-y-2">
        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded">Modelový příklad — nejde o právně závazný vzor</span>
        <h3 className="font-bold text-sm text-slate-900">Příklad: Informování otce o plánovaném očkování</h3>
        <p className="text-xs text-slate-700 leading-relaxed">
          Matka objednala dítě na běžné povinné očkování, ale otci nesdělila termín. Otec kontaktoval přímo ordinaci pediatra. Pediatr otci termín sdělil a umožnil mu účast na prohlídce. Postup pediatra byl zcela v souladu s § 31 zákona č. 372/2011 Sb., neboť rodičovská odpovědnost otce nebyla omezená.
        </p>
      </div>

      {/* Risks / What to watch out for */}
      <div className="bg-rose-50 p-5 rounded-2xl border border-rose-200 space-y-2 text-xs text-rose-950">
        <h3 className="font-bold text-sm text-rose-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600" /> Na co si dát pozor (Časté chyby)
        </h3>
        <ul className="list-disc pl-5 space-y-1 text-rose-900">
          <li><strong>Pozor na automatické tvrzení:</strong> «„Vždy musí rozhodnout oba rodiče.“» U běžné denní péče a standardních vyšetření stačí jednání jednoho rodiče. Souhlas obou se vyžaduje u významných záležitostí.</li>
          <li><strong>Nezneužívejte veto:</strong> Bezdůvodné blokování potřebné zdravotní péče dítěti druhým rodičem může být soudem posouzeno jako jednání v rozporu s nejlepším zájmem dítěte.</li>
        </ul>
      </div>

      {/* FAQ */}
      <FaqAccordion
        items={[
          {
            q: 'Může lékař odmítnout sdělit informace otci, protože si to matka nepřeje?',
            a: 'Ne. Pokud otec nebyl soudně zbaven rodičovské odpovědnosti, přání druhého rodiče nemá žádný právní význam. Lékař je ze zákona (§ 31 č. 372/2011 Sb.) povinen informace poskytnout.'
          },
          {
            q: 'Co když druhý rodič nesouhlasí s povinným očkováním?',
            a: 'Povinná očkování stanovená vyhláškou spadají pod plnění zákonné povinnosti. Pokud jeden rodič odmítá povinné očkování bez zdravotní indikace, může se druhý rodič obrátit na opatrovnický soud nebo nechat dítě očkovat v rámci ochrany jeho zdraví.'
          },
          {
            q: 'Mohu změnit pediatra dítěte bez souhlasu matky?',
            a: 'Změna ošetřujícího lékaře je považována za závažnou záležitost (§ 877 o.z.), u které je vyžadována dohoda obou rodičů. Pokud se nedohodnete, o změně pediatra rozhodne soud.'
          }
        ]}
      />

      {/* CTA */}
      <div className="bg-teal-900 text-white p-6 rounded-2xl space-y-3 print:hidden">
        <h3 className="font-bold text-base">Potřebujete písemně požádat lékaře o informace?</h3>
        <p className="text-xs text-teal-100">
          Vygenerujte si oficiální písemnou žádost pediatrovi podle zákona o zdravotních službách.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            onClick={() => onNavigate ? onNavigate('/ai-formulare?template=zdravotni-informace') : (window.location.href = '/ai-formulare?template=zdravotni-informace')}
            className="inline-flex items-center gap-2 bg-teal-400 hover:bg-teal-300 text-teal-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            <span>Otevřít AI Formulář pro lékaře</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <SubpageFooter
        sources={[
          'Zákon č. 89/2012 Sb., občanský zákoník (§ 858, § 865, § 876, § 877 o.z.)',
          'Zákon č. 372/2011 Sb., o zdravotních službách (§ 28, § 31, § 35, § 38)',
          'Listina základních práv a svobod (čl. 32 odst. 4)'
        ]}
        related={[
          { title: 'Zdravotnická dokumentace', url: '/zdravotni-pece/dokumentace', icon: <FileText className="w-4 h-4" /> },
          { title: 'Komunikace s lékařem', url: '/zdravotni-pece/komunikace', icon: <MessageSquare className="w-4 h-4" /> },
          { title: 'Přehled odborníků', url: '/zdravotni-pece/odbornici', icon: <Users className="w-4 h-4" /> }
        ]}
        onNavigate={onNavigate}
      />
    </div>
  );
};

