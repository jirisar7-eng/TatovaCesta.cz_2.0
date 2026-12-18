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

export const KomunikaceSubpage: React.FC<SubpageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-8 pt-4 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
      <SeoHead
        title="Komunikace s lékařem a druhým rodičem o zdraví dítěte"
        description="Návod na věcnou komunikaci s pediatrem, aplikace metody BIFF a jak nezatahovat zdravotníky do rodičovského konfliktu."
        canonicalPath="/zdravotni-pece/komunikace"
      />

      <SubpageHeader
        title="Komunikace s lékařem & druhým rodičem"
        badge="Komunikace"
        description="Praktické zásady pro věcné předávání zdravotních informací bez zbytečných emocí a zatahování zdravotníků do sporu."
        icon={<MessageSquare className="w-4 h-4 text-teal-400" />}
        onNavigate={onNavigate}
      />

      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-teal-600" /> Metoda BIFF v komunikaci o zdraví
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          Při řešení zdravotního stavu dítěte s druhým rodičem nebo lékařem udržujte komunikaci v duchu metody <strong>BIFF</strong>:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <strong className="text-teal-700 block mb-1">Brief (Stručná)</strong>
            Nepište dlouhé odstavec týkající se minulých sporů. Uveďte pouze fakta o zdraví dítěte.
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <strong className="text-teal-700 block mb-1">Informative (Informativní)</strong>
            Zprostředkujte pouze fakta: teplota, název léku, dávkování, čas další kontroly.
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <strong className="text-teal-700 block mb-1">Friendly (Zdvořilá)</strong>
            Udržujte neutrální, zdvořilý tón bez ironie či osočování.
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <strong className="text-teal-700 block mb-1">Firm (Jasná & Pevná)</strong>
            Jasně definujte, jaký krok následuje nebo co potřebujete potvrdit.
          </div>
        </div>
      </section>

      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-teal-600" /> Nezatahujte pediatra do sporu rodičů
        </h2>
        <div className="text-sm text-slate-700 space-y-2 leading-relaxed">
          <p>
            Dětský lékař je zdravotník, nikoli opatrovnický soudce ani policista. Jeho prvořadým úkolem je péče o zdraví dítěte.
          </p>
          <ul className="list-disc pl-5 text-xs space-y-1 text-slate-700">
            <li>Nežádejte po lékaři hodnocení rodičovských schopností druhého rodiče.</li>
            <li>Komunikujte věcně: ptejte se na zdravotní stav, léčbu, režim a kontroly.</li>
            <li>Respektujte časové možnosti ordinace.</li>
          </ul>
        </div>
      </section>

      {/* Model Examples */}
      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-300 space-y-3">
        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded">Modelové příklady communications — nejde o právně závazný vzor</span>
        
        <div className="space-y-2 text-xs">
          <div className="bg-rose-50 p-3 rounded-lg border border-rose-200 text-rose-950">
            <strong className="text-rose-700 block mb-0.5">Nevhodná zpráva (zatahující do sporu):</strong>
            „Opět jsi mi předala dítě nemocné a bez léků! Jak je možné, že jsi s ním nešla k doktorovi? Okamžitě mi napiš, co jsi zase zanedbala!“
          </div>
          <div className="bg-teal-50 p-3 rounded-lg border border-teal-200 text-teal-950">
            <strong className="text-teal-800 block mb-0.5">Vhodná zpráva (BIFF metoda):</strong>
            „Ahoj, syn má teplotu 38.2 °C. Podal jsem v 14:00 Nurofen 5ml. Zítra v 9:00 jdeme k pediatrovi na kontrolu. O výsledku tě budu hned informovat.“
          </div>
        </div>
      </div>

      <FaqAccordion
        items={[
          {
            q: 'Co když druhý rodič odmítá předat informace o proběhlé návštěvě lékaře?',
            a: 'Pokud druhý rodič nespolupracuje, kontaktujte ordinaci pediatra přímo. Jako zákonný zástupce máte právo na informace od lékaře bez ohledu na druhého rodiče.'
          }
        ]}
      />

      <SubpageFooter
        sources={[
          'Metodika BIFF (High Conflict Institute)',
          'Zákon č. 89/2012 Sb., občanský zákoník (§ 888 povinnost předávat si informace)'
        ]}
        related={[
          { title: 'Předávání informací', url: '/zdravotni-pece/predavani', icon: <Share2 className="w-4 h-4" /> },
          { title: 'Práva rodiče', url: '/zdravotni-pece/prava-rodice', icon: <Scale className="w-4 h-4" /> }
        ]}
        onNavigate={onNavigate}
      />
    </div>
  );
};

