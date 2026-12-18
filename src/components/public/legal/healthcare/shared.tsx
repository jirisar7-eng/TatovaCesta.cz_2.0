import React, { useState, useEffect } from 'react';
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
import { SeoHead } from '../../SeoHead';

export interface SubpageProps {
  onNavigate?: (path: string) => void;
}

// Common Subpage Header
export const SubpageHeader: React.FC<{
  title: string;
  badge: string;
  description: string;
  icon: React.ReactNode;
  onNavigate?: (path: string) => void;
}> = ({ title, badge, description, icon, onNavigate }) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <button
          onClick={() => onNavigate ? onNavigate('/zdravotni-pece') : (window.location.href = '/zdravotni-pece')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-900 bg-teal-50 hover:bg-teal-100 px-4 py-2 rounded-xl border border-teal-200/80 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Zpět na Zdravotní péči</span>
        </button>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Vytisknout</span>
        </button>
      </div>

      <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-bold">
            {icon}
            <span>{badge}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">{title}</h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-3xl leading-relaxed">{description}</p>
        </div>
      </div>

      <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 flex gap-3 text-xs text-amber-900">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
        <p>
          <strong>Právní & zdravotní upozornění:</strong> Informace na této stránce mají obecný edukační charakter. Nenahrazují individuální právní poradenství ani zdravotní péči poskytovanou zdravotnickým pracovníkem.
        </p>
      </div>
    </div>
  );
};

// Common Subpage Footer / Return
export const SubpageFooter: React.FC<{
  sources: string[];
  related: { title: string; url: string; icon: React.ReactNode }[];
  onNavigate?: (path: string) => void;
}> = ({ sources, related, onNavigate }) => {
  return (
    <div className="space-y-6 pt-6 border-t border-slate-200">
      {/* Related topics */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">Související témata</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {related.map((rel, idx) => (
            <button
              key={idx}
              onClick={() => onNavigate ? onNavigate(rel.url) : (window.location.href = rel.url)}
              className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-left transition-colors group cursor-pointer"
            >
              <div className="p-2 rounded-lg bg-white border border-slate-200 text-teal-600 group-hover:text-teal-700 shrink-0">
                {rel.icon}
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-teal-900">{rel.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Sources */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-500 space-y-1">
        <strong className="text-slate-700 block">Použité primární zdroje & právní předpisy:</strong>
        <ul className="list-disc pl-5 space-y-0.5">
          {sources.map((src, idx) => (
            <li key={idx}>{src}</li>
          ))}
        </ul>
        <p className="pt-1 text-[10px] text-slate-400">Aktuálnost ověřena k: Srpen 2026. Zdrojová provenance: e-Sbírka ČR, MZČR, ČSSZ.</p>
      </div>

      {/* Return button */}
      <div className="pt-2 text-center print:hidden">
        <button
          onClick={() => onNavigate ? onNavigate('/zdravotni-pece') : (window.location.href = '/zdravotni-pece')}
          className="inline-flex items-center gap-2 text-sm font-bold text-teal-800 bg-teal-100 hover:bg-teal-200 px-6 py-3 rounded-xl transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Zpět na hlavní rozcestník Zdravotní péče</span>
        </button>
      </div>
    </div>
  );
};

// Common FAQ Accordion Component
export const FaqAccordion: React.FC<{ items: { q: string; a: string }[] }> = ({ items }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
        <HelpCircle className="w-5 h-5 text-teal-600" /> Časté otázky (FAQ)
      </h3>
      <div className="space-y-2">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <button
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full flex items-center justify-between p-4 text-left font-bold text-sm text-slate-900 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <span>{item.q}</span>
                {isOpen ? <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />}
              </button>
              {isOpen && (
                <div className="p-4 text-sm text-slate-700 bg-white border-t border-slate-100 leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// 1. SUBPAGE: PRÁVA RODIČE (/zdravotni-pece/prava-rodice)
// ==========================================
