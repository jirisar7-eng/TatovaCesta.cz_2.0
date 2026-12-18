import React from 'react';
import {
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { sanitizeCtaUrl } from '../utils';

// ---------------------------------------------------------------------------
// 5. GuideSectionAdapter ("Nevíte, co řešit jako první?")
// ---------------------------------------------------------------------------
export interface GuideSectionProps {
  title?: string;
  text?: string;
  ctaText?: string;
  ctaUrl?: string;
}

export const GuideSectionAdapter: React.FC<GuideSectionProps> = ({
  title = 'Nevíte, co řešit jako první?',
  text = 'Použijte našeho průvodce. Odpovězte na několik jednoduchých otázek a portál vám sestaví orientační seznam oblastí, které mohou být pro vaši situaci důležité.',
  ctaText = 'Spustit průvodce',
  ctaUrl = '/ai-guide',
}) => {
  const safeUrl = sanitizeCtaUrl(ctaUrl);

  return (
    <section className="py-14 sm:py-18 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white w-full border-b border-slate-800">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 text-amber-300 flex items-center justify-center mx-auto mb-6">
          <Sparkles className="w-6 h-6" />
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-4">
          {title}
        </h2>
        <p className="text-base sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed mb-8">
          {text}
        </p>
        <a
          href={safeUrl}
          className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-amber-400 text-slate-950 font-extrabold shadow-lg hover:bg-amber-300 transition-all text-sm"
        >
          <span>{ctaText}</span>
          <ArrowRight className="w-4 h-4" />
        </a>
      </div>
    </section>
  );
};
