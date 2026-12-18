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

export const PredavaniSubpage: React.FC<SubpageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-8 pt-4 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
      <SeoHead
        title="Předávání zdravotních informací o dítěti mezi rodiči"
        description="Doporučená struktura předávání zdravotních údajů, přehledová tabulka a modelové příklady věcných zpráv."
        canonicalPath="/zdravotni-pece/predavani"
      />

      <SubpageHeader
        title="Předávání zdravotních informací"
        badge="Předávání informací"
        description="Praktický návod a doporučená struktura zápisu pro bezpečné předávání informací o zdravotním stavu dítěte."
        icon={<Share2 className="w-4 h-4 text-teal-400" />}
        onNavigate={onNavigate}
      />

      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Share2 className="w-5 h-5 text-teal-600" /> Doporučená struktura předávaných informací
        </h2>
        
        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                <th className="p-3">Informace</th>
                <th className="p-3">Co předat</th>
                <th className="p-3">Příklad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              <tr>
                <td className="p-3 font-bold text-slate-900">Aktuální stav</td>
                <td className="p-3">Jak se stav vyvíjel, teplota</td>
                <td className="p-3">„Ráno bez teploty, večer 37.8 °C.“</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">Léky</td>
                <td className="p-3">Název, dávka, čas podání</td>
                <td className="p-3">„Nurofen 5ml podán v 14:00.“</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">Alergie</td>
                <td className="p-3">Důležité reakce na léky či stravu</td>
                <td className="p-3">„Alergie na Penicilin.“</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">Kontrola</td>
                <td className="p-3">Datum, čas a místo kontroly</td>
                <td className="p-3">„Kontrola u pediatra ve čtvrtek v 8:30.“</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">Režim</td>
                <td className="p-3">Pokyny lékaře ke cvičení/klidu</td>
                <td className="p-3">„Klidový režim bez tělocviku do pátku.“</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Model Example */}
      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-300 space-y-2">
        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded">Modelový příklad — nejde o právně závazný vzor</span>
        <h3 className="font-bold text-sm text-slate-900">Vzorový předávací protokolek zprávy:</h3>
        <p className="text-xs font-mono bg-white p-3 rounded-lg border border-slate-200 text-slate-800 leading-relaxed">
          Předání syna Jakuba (6.9.2026):<br/>
          - Teplota: Ráno 36.6 °C, bez horečky.<br/>
          - Léky: Aerius 2.5ml užit v 8:00 ráno. Další dávka zítra v 8:00.<br/>
          - Lékař: Pediatr MUDr. Novák doporučil klidový režim do konce týdne.<br/>
          - Kontrola: Příští úterý v 10:00.
        </p>
      </div>

      <SubpageFooter
        sources={[
          'Zákon č. 89/2012 Sb., občanský zákoník (§ 888 o.z.)'
        ]}
        related={[
          { title: 'Komunikace s lékařem', url: '/zdravotni-pece/komunikace', icon: <MessageSquare className="w-4 h-4" /> },
          { title: 'Checklist', url: '/zdravotni-pece/checklist', icon: <CheckSquare className="w-4 h-4" /> }
        ]}
        onNavigate={onNavigate}
      />
    </div>
  );
};

