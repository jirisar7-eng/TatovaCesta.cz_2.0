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

export const DokumentaceSubpage: React.FC<SubpageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-8 pt-4 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
      <SeoHead
        title="Zdravotnická dokumentace dítěte — Práva a nahlížení"
        description="Jak získat výpis, nahlížet do zdravotnické dokumentace podle § 65 zákona č. 372/2011 Sb. a řešit případné obstrukce."
        canonicalPath="/zdravotni-pece/dokumentace"
      />

      <SubpageHeader
        title="Zdravotnická dokumentace dítěte"
        badge="Dokumentace"
        description="Detailní průvodce právem na nahlížení do zdravotnické dokumentace, pořizování kopií a postupem při nesoučinnosti poskytovatele."
        icon={<FileText className="w-4 h-4 text-teal-400" />}
        onNavigate={onNavigate}
      />

      {/* Anchor Nav */}
      <div className="bg-slate-100 p-4 rounded-2xl flex flex-wrap gap-2 text-xs font-semibold print:hidden">
        <span className="text-slate-500 flex items-center gap-1"><Info className="w-3.5 h-3.5" /> Obsah stránky:</span>
        <a href="#pravo" className="text-teal-700 hover:underline bg-white px-2.5 py-1 rounded-lg border border-slate-200">Právo na nahlížení</a>
        <a href="#postup" className="text-teal-700 hover:underline bg-white px-2.5 py-1 rounded-lg border border-slate-200">Postup žádosti</a>
        <a href="#obstrukce" className="text-teal-700 hover:underline bg-white px-2.5 py-1 rounded-lg border border-slate-200">Řešení obstrukcí</a>
      </div>

      {/* Section 1: Právo na nahlížení */}
      <section id="pravo" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <FileText className="w-5 h-5 text-teal-600" /> Právo na nahlížení a kopie (§ 65 zákona č. 372/2011 Sb.)
        </h2>
        <div className="text-sm text-slate-700 space-y-3 leading-relaxed">
          <p>
            Podle § 65 odst. 1 písm. a) zákona č. 372/2011 Sb., o zdravotních službách, mají zákonní zástupci nezletilého pacienta právo <strong>nahlížet do zdravotnické dokumentace, pořizovat si z ní výpisy nebo kopie</strong>.
          </p>
          <div className="bg-teal-50 p-4 rounded-xl border border-teal-200 font-medium text-teal-900 text-xs sm:text-sm">
            <strong>Důležitý právní fakt:</strong> Právo nahlížet do dokumentace náleží oběma zákonným zástupcům nezávisle na sobě. Lékař nesmí k nahlížení či vydání kopie vyžadovat souhlas druhého rodiče.
          </div>
        </div>
      </section>

      {/* Section 2: Postup žádosti */}
      <section id="postup" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Clock className="w-5 h-5 text-teal-600" /> Praktický postup při žádosti o dokumentaci
        </h2>
        <ol className="list-decimal pl-5 text-sm text-slate-700 space-y-3 leading-relaxed">
          <li>
            <strong>Ústní či písemná žádost:</strong> Požádejte ošetřujícího pediatra či specialistu o nahlédnutí nebo pořízení kopií dokumentace. Doporučuje se písemná forma (e-mail s doručením nebo doporučený dopis).
          </li>
          <li>
            <strong>Lhůta pro vyřízení:</strong> Podle § 66 odst. 1 zákona č. 372/2011 Sb. je poskytovatel zdravotních služeb povinen umožnit nahlédnutí nebo pořídit výpis/kopii <strong>do 30 dnů od obdržení žádosti</strong>.
          </li>
          <li>
            <strong>Úhrada nákladů:</strong> Poskytovatel může požadovat úhradu ve výši, která nesmí překročit náklady spojené s pořízením kopií (např. běžná cena fotokopií a poštovného).
          </li>
        </ol>
      </section>

      {/* Section 3: Řešení obstrukcí */}
      <section id="obstrukce" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-600" /> Postup při odmítnutí nebo obstrukcích ze strany lékaře
        </h2>
        <div className="text-sm text-slate-700 space-y-3 leading-relaxed">
          <p>Pokud se setkáte s tvrzením „matka/otec si nepřeje, abych vám dokumentaci ukázal“:</p>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
            <p>1. Zašlete lékaři písemnou žádost s odkazem na <strong>§ 65 odst. 1 písm. a) zákona č. 372/2011 Sb.</strong></p>
            <p>2. Upozorněte lékaře, že odepření dokumentace zákonnému zástupci je přestupkem podle zákona o zdravotních službách.</p>
            <p>3. Při přetrvávajícím odmítání podejte písemnou stížnost zřizovateli zdravotnického zařízení (u soukromého ordinace Krajskému úřadu, odboru zdravotnictví, případně České lékařské komoře).</p>
          </div>
        </div>
      </section>

      {/* Model Example */}
      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-300 space-y-2">
        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded">Modelový příklad — nejde o právně závazný vzor</span>
        <h3 className="font-bold text-sm text-slate-900">Příklad: Žádost o kopii zdravotní karty u dětského alergologa</h3>
        <p className="text-xs text-slate-700 leading-relaxed">
          Otec se dozvěděl, že dítě navštěvuje alergologii. Sestřička odmítla vydat kopii zprávy bez přítomnosti matky. Otec zaslal doporučený dopis vedoucímu lékaři s odkazem na § 65 zákona č. 372/2011 Sb. Do 10 dnů obdržel kopii zprávy e-mailem v PDF za úhradu nákladů 50 Kč.
        </p>
      </div>

      <FaqAccordion
        items={[
          {
            q: 'Může si lékař za pořízení kopií účtovat tisícové částky?',
            a: 'Ne. Úhrada nákladů podle zákona nesmí přesáhnout skutečně vynaložené náklady (obvykle několik korun za stranu fotokopie nebo cenu za naskenování).'
          },
          {
            q: 'Má otec právo nahlížet do zpráv dětského psychologa?',
            a: 'Ano, pokud je psycholog poskytovatelem zdravotních služeb (klinický psycholog). U školních psychologů platí pravidla školského zákona.'
          }
        ]}
      />

      {/* CTA */}
      <div className="bg-teal-900 text-white p-6 rounded-2xl space-y-3 print:hidden">
        <h3 className="font-bold text-base">Stáhněte si připravený vzor nebo vygenerujte žádost</h3>
        <p className="text-xs text-teal-100">
          Využijte připravené právní formuláře pro písemnou žádost pediatrovi.
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            onClick={() => onNavigate ? onNavigate('/ai-formulare?template=zdravotni-informace') : (window.location.href = '/ai-formulare?template=zdravotni-informace')}
            className="inline-flex items-center gap-2 bg-teal-400 hover:bg-teal-300 text-teal-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            <span>Generovat Žádost (AI Formuláře)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onNavigate ? onNavigate('/ke-stazeni') : (window.location.href = '/ke-stazeni')}
            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl border border-slate-700 transition-colors cursor-pointer"
          >
            <span>Vzory ke stažení</span>
            <FileText className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <SubpageFooter
        sources={[
          'Zákon č. 372/2011 Sb., o zdravotních službách (§ 65 a § 66 nahlížení a kopie)',
          'Správní řád č. 500/2004 Sb. (§ 38 nahlížení do spisu)'
        ]}
        related={[
          { title: 'Práva rodiče', url: '/zdravotni-pece/prava-rodice', icon: <Scale className="w-4 h-4" /> },
          { title: 'Komunikace s lékařem', url: '/zdravotni-pece/komunikace', icon: <MessageSquare className="w-4 h-4" /> },
          { title: 'Checklist', url: '/zdravotni-pece/checklist', icon: <CheckSquare className="w-4 h-4" /> }
        ]}
        onNavigate={onNavigate}
      />
    </div>
  );
};

