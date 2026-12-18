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
import { SubpageProps, SubpageHeader, SubpageFooter } from './shared';

export const PsychologieSubpage: React.FC<SubpageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-8 pt-4 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
      <SeoHead
        title="Dětská psychologická a psychiatrická péče"
        description="Pravidla pro návštěvu dětského psychologa, krizovou intervenci, souhlas rodičů a prolink na psychologický modul."
        canonicalPath="/zdravotni-pece/psychologie"
      />

      <SubpageHeader
        title="Dětská psychologická a psychiatrická péče"
        badge="Psychologie & Psychiatrie"
        description="Pravidla odborné péče o psychické zdraví dítěte v náročném období opatrovnického sporu."
        icon={<Activity className="w-4 h-4 text-teal-400" />}
        onNavigate={onNavigate}
      />

      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Activity className="w-5 h-5 text-teal-600" /> Dětský psycholog vs. Dětský psychiatr
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <h3 className="font-bold text-slate-900">Dětský psycholog / Terapeut</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Poskytuje psychologické poradenství, terapii a krizovou intervenci. Pomáhá dítěti zpracovat náročné emoce z rozpadu rodiny.
            </p>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <h3 className="font-bold text-slate-900">Dětský psychiatr</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Lékař se specializací na duševní zdraví. Diagnostikuje závažnější psychické poruchy a může indikovat farmakoterapii.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-teal-600" /> Souhlas rodičů a ochrana dítěte
        </h2>
        <ul className="list-disc pl-5 text-xs text-slate-700 space-y-2 leading-relaxed">
          <li><strong>Krizová intervence:</strong> V akutních krizových situacích (např. akutní trauma, sebepoškozování) může být poskytnuta okamžitá krizová pomoc bez odkladu.</li>
          <li><strong>Dlouhodobá péče:</strong> Dlouhodobá psychoterapie či odborné vyšetření spadá pod významné záležitosti (§ 877 o.z.), kde by měli být informováni a dát souhlas oba rodiče.</li>
          <li><strong>Ochrana soukromí dítěte:</strong> Terapie slouží k pomoci dítěti, nikoli k vytváření "důkazních materiálů pro opatrovnický soud" proti druhému rodiči.</li>
        </ul>
      </section>

      {/* Warning regarding laická diagnostika */}
      <div className="bg-amber-50 p-5 rounded-2xl border border-amber-200 space-y-2 text-xs text-amber-950">
        <h3 className="font-bold text-sm text-amber-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" /> Důležité: Zamezení laické diagnostice
        </h3>
        <p className="leading-relaxed">
          Vyhněte se laickému určování diagnóz dítěte či druhého rodiče na základě internetových článků.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
          <div className="bg-rose-100/80 p-2 rounded text-rose-900">❌ „Dítě má PAS / trauma z otce.“</div>
          <div className="bg-teal-100/80 p-2 rounded text-teal-900">✅ „Při podezření na PAS je vhodné odborné vyšetření u dětského klinického psychologa.“</div>
        </div>
      </div>

      {/* Prolink CTA */}
      <div className="bg-gradient-to-r from-teal-900 to-slate-900 text-white p-6 rounded-2xl space-y-3 print:hidden">
        <h3 className="font-bold text-base">Hledáte hlubší edukační podklady k psychologickému vývoji dítěte?</h3>
        <p className="text-xs text-slate-200">
          Navštivte náš hlavní modul věnovaný psychologickému vývoji, věkovým etapám a emocím dítěte.
        </p>
        <button
          onClick={() => onNavigate ? onNavigate('/psychologie') : (window.location.href = '/psychologie')}
          className="inline-flex items-center gap-2 bg-teal-400 hover:bg-teal-300 text-teal-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
        >
          <span>Přejít na modul Psychologie & Emoce dítěte</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      <SubpageFooter
        sources={[
          'Zákon č. 89/2012 Sb., občanský zákoník (§ 877 významné záležitosti)',
          'Zákon č. 372/2011 Sb., o zdravotních službách',
          'Etický kodex Českomoravské psychologické společnosti (ČMPS)'
        ]}
        related={[
          { title: 'Psychologický vývoj', url: '/psychologie', icon: <Activity className="w-4 h-4" /> },
          { title: 'Krizová pomoc', url: '/krizova-pomoc', icon: <HeartPulse className="w-4 h-4" /> }
        ]}
        onNavigate={onNavigate}
      />
    </div>
  );
};

