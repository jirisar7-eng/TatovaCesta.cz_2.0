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

export const OdborniciSubpage: React.FC<SubpageProps> = ({ onNavigate }) => {
  const roles = [
    {
      title: 'Pediatr (Praktický lékař pro děti a dorost)',
      what: 'Běžná zdravotní péče, preventivní prohlídky, očkování, nahlížení do dokumentace, vystavení OČR.',
      expect: 'Odbornou zdravotní péči. Pediatr není soudce a neřeší opatrovnické spory rodičů.',
      when: 'Při nemoci dítěte, preventivní prohlídce, potřebě zdravotní dokumentace nebo vystavení OČR.'
    },
    {
      title: 'Specialista (neurolog, alergolog, ortoped apod.)',
      what: 'Specializovaná vyšetření a cílena léčba konkrétního zdravotního problému.',
      expect: 'Lékařskou zprávu z vyšetření. Druhý rodič má právo na kopii zprávy.',
      when: 'Při indikaci od pediatra nebo zhoršení specifického zdravotního stavu.'
    },
    {
      title: 'Dětský psycholog / Terapeut',
      what: 'Psychologická podpora, dětská psychoterapie, pomáhání zvládat rozchod rodičů.',
      expect: 'Podporu pro dítě. Psycholog neslouží jako sběratel důkazů pro opatrovnický soud.',
      when: 'Při výrazných změnách chování, úzkostech, problémech ve škole či traumatu.'
    },
    {
      title: 'Dětský psychiatr',
      what: 'Diagnostika a léčba závažnějších psychických a psychiatrických poruch, případná farmakoterapie.',
      expect: 'Lékařskou diagnostiku a léčebný plán.',
      when: 'Při doporučení pediatra či psychologa při závažných psychických obtížích.'
    },
    {
      title: 'Právník / Právní poradce',
      what: 'Právní zastoupení, sepisování návrhů k opatrovnickému soudu, obrana práv rodiče.',
      expect: 'Právní rozbor situace a procesní zastoupení.',
      when: 'Při odmítání součinnosti ze strany lékaře, maření práv nebo soudním řízení.'
    },
    {
      title: 'OSPOD (Orgán sociálně-právní ochrany dětí)',
      what: 'Opatrovník dítěte jmenovaný soudem v opatrovnickém řízení.',
      expect: 'Sociální šetření. OSPOD není soud ani lékař a nestanovuje diagnózy.',
      when: 'V rámci probíhajícího opatrovnického soudního řízení.'
    },
    {
      title: 'ČSSZ (Česká správa sociálního zabezpečení)',
      what: 'Schvalování a výplata dávky Ošetřovného (OČR).',
      expect: 'Administraci a výplatu OČR.',
      when: 'Při podání Žádosti o ošetřovné od ošetřujícího lékaře.'
    }
  ];

  return (
    <div className="space-y-8 pt-4 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
      <SeoHead
        title="Přehled odborníků ve zdravotnictví a opatrovnictví"
        description="Přehled rolí a kompetencí: pediatr, specialista, dětský psycholog, psychiatr, právník, OSPOD a ČSSZ."
        canonicalPath="/zdravotni-pece/odbornici"
      />

      <SubpageHeader
        title="Přehled odborníků a jejich kompetencí"
        badge="Přehled odborníků"
        description="Jasné vymezení odpovědností jednotlivých rolí ve zdravotní, psychologické a právní péči o dítě."
        icon={<Users className="w-4 h-4 text-teal-400" />}
        onNavigate={onNavigate}
      />

      <div className="space-y-4">
        {roles.map((role, idx) => (
          <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal-600 shrink-0" /> {role.title}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <strong className="text-slate-900 block mb-0.5">Co řeší:</strong>
                <span className="text-slate-700">{role.what}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <strong className="text-slate-900 block mb-0.5">Co očekávat:</strong>
                <span className="text-slate-700">{role.expect}</span>
              </div>
              <div className="bg-teal-50/70 p-3 rounded-xl border border-teal-100">
                <strong className="text-teal-900 block mb-0.5">Kdy se obrátit:</strong>
                <span className="text-teal-950">{role.when}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <SubpageFooter
        sources={['Přehled kompetencí podle platného právního řádu ČR']}
        related={[
          { title: 'Práva rodiče', url: '/zdravotni-pece/prava-rodice', icon: <Scale className="w-4 h-4" /> },
          { title: 'Psychologie', url: '/zdravotni-pece/psychologie', icon: <Activity className="w-4 h-4" /> }
        ]}
        onNavigate={onNavigate}
      />
    </div>
  );
};
