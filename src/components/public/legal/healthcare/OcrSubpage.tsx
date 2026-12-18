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

export const OcrSubpage: React.FC<SubpageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-8 pt-4 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
      <SeoHead
        title="Ošetřovné (OČR) pro otce — Podmínky a střídání"
        description="Detailní právní průvodce Ošetřovným člena rodiny (OČR) podle zákona č. 187/2006 Sb., střídáním rodičů a postupem u ČSSZ."
        canonicalPath="/zdravotni-pece/ocr"
      />

      <SubpageHeader
        title="Ošetřovné (OČR) a péče o nemocné dítě"
        badge="OČR & ČSSZ"
        description="Kompletní přehled podmínek pro čerpání Ošetřovného člena rodiny (OČR) zaměstnancem, střídání v péči a postupu vůči ČSSZ."
        icon={<Briefcase className="w-4 h-4 text-teal-400" />}
        onNavigate={onNavigate}
      />

      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-teal-600" /> Právní úprava OČR (§ 39 zákona č. 187/2006 Sb.)
        </h2>
        <div className="text-sm text-slate-700 space-y-3 leading-relaxed">
          <p>
            Ošetřovné je dávka nemocenského pojištění, na kterou má nárok zaměstnanec, který nemůže pracovat z důvodu ošetřování nemocného dítěte.
          </p>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
            <h3 className="font-bold text-slate-900">Základní zákonné podmínky:</h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-700">
              <li><strong>Věk dítěte:</strong> Dítě mladší 10 let (u starších dětí pouze při závažném zdravotním stavu vyžadujícím ošetřování podle lékaře).</li>
              <li><strong>Společná domácnost:</strong> Zaměstnanec musí žít s dítětem ve společné domácnosti. <em>Při střídavé péči nebo stanoveném styku se tato podmínka podle ČSSZ považuje za splněnou u obou rodičů.</em></li>
              <li><strong>Délka podpůrčí doby:</strong> Standardně max. 9 kalendářních dnů (u osamělého zaměstnance až 16 dnů).</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-teal-600" /> Střídání se v ošetřování během jedné nemoci
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          Podle § 39 odst. 4 zákona č. 187/2006 Sb. se v témže případě ošetřování mohou rodiče <strong>jednou vystřídat</strong>.
        </p>
        <div className="bg-teal-50 p-4 rounded-xl border border-teal-200 text-xs text-teal-950 space-y-1">
          <strong>Postup při střídání:</strong>
          <p>
            Druhý rodič vyplní tiskopis ČSSZ „Žádost o ošetřovné pro osobu, která převzala ošetřování (péči)“ a předá jej svému zaměstnavateli. Celková podpůrčí doba (9 dnů) se nesčítá, ale započítává se do ní doba ošetřování prvního rodiče.
          </p>
        </div>
      </section>

      {/* Official Link */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h3 className="font-bold text-sm">Oficiální informace a tiskopisy ČSSZ</h3>
          <p className="text-xs text-slate-300">Podrobné informace a elektronické tiskopisy naleznete na portálu České správy sociálního zabezpečení.</p>
        </div>
        <a
          href="https://www.cssz.cz"
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-2 bg-teal-400 hover:bg-teal-300 text-teal-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer shrink-0"
        >
          <span>Navštívit portál ČSSZ</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <SubpageFooter
        sources={[
          'Zákon č. 187/2006 Sb., o nemocenském pojištění (§ 39 až § 41 ošetřovné)',
          'Oficiální metodika České správy sociálního zabezpečení (ČSSZ)'
        ]}
        related={[
          { title: 'Nemoc dítěte', url: '/zdravotni-pece/nemoc', icon: <Thermometer className="w-4 h-4" /> },
          { title: 'Předávání informací', url: '/zdravotni-pece/predavani', icon: <Share2 className="w-4 h-4" /> }
        ]}
        onNavigate={onNavigate}
      />
    </div>
  );
};

