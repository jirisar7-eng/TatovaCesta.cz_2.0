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

export const NemocSubpage: React.FC<SubpageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-8 pt-4 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
      <SeoHead
        title="Nemoc dítěte a režimová opatření"
        description="Praktický průvodce péčí o nemocné dítě, dávkováním lécí podle zdravotníka a předáváním informací mezi rodiči."
        canonicalPath="/zdravotni-pece/nemoc"
      />

      <SubpageHeader
        title="Nemoc dítěte a režimová opatření"
        badge="Nemoc dítěte"
        description="Praktický návod pro bezpečné zvládnutí běžného onemocnění dítěte v péči jednoho či druhého rodiče."
        icon={<Thermometer className="w-4 h-4 text-teal-400" />}
        onNavigate={onNavigate}
      />

      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Thermometer className="w-5 h-5 text-teal-600" /> Běžné onemocnění a klidový režim
        </h2>
        <div className="text-sm text-slate-700 space-y-3 leading-relaxed">
          <p>
            Při běžném onemocnění (teplota, viróza, rýma) má dítě nárok na klidové prostředí, pitný režim a dodržování pokynů ošetřujícího lékaře.
          </p>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
            <strong className="text-slate-900 block font-bold">Léky a dávkování:</strong>
            <p>
              Podávejte lék <strong>výhradně podle pokynů ošetřujícího lékaře nebo příbalového letáku</strong>. Vyvarujte se svévolného měnění dávkování či zkoušení neověřených léčebných postupů.
            </p>
          </div>
        </div>
      </section>

      {/* Warning box */}
      <div className="bg-rose-50 p-5 rounded-2xl border border-rose-200 space-y-2 text-xs text-rose-950">
        <h3 className="font-bold text-sm text-rose-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600" /> Zákaz laické diagnózy a vlastního dávkování
        </h3>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Žádná laická diagnóza:</strong> Určování diagnózy náleží výhradně lékaři.</li>
          <li><strong>Žádné vlastní dávkování:</strong> Vždy dodržujte přesné dávkování a časový odstup léků (např. paracetamol / ibuprofen) určený lékařem nebo lékárníkem.</li>
          <li><strong>Kdy kontaktovat lékaře:</strong> Při horečce trvající déle než 3 dny, febrilních křečích, nelepšícím se stavu či potížích s dýcháním ihned vyhledejte lékařskou pomoc.</li>
        </ul>
      </div>

      <SubpageFooter
        sources={[
          'Doporučené postupy České pediatrické společnosti ČLS JEP',
          'Národní zdravotnický informační portál (NZIP)'
        ]}
        related={[
          { title: 'Ošetřovné (OČR)', url: '/zdravotni-pece/ocr', icon: <Briefcase className="w-4 h-4" /> },
          { title: 'Předávání informací', url: '/zdravotni-pece/predavani', icon: <Share2 className="w-4 h-4" /> }
        ]}
        onNavigate={onNavigate}
      />
    </div>
  );
};

