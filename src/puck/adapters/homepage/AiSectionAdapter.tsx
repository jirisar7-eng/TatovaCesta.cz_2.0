import React from 'react';
import {
  Sparkles,
  ArrowRight,
  AlertCircle,
  Brain,
} from 'lucide-react';
import { sanitizeCtaUrl } from '../utils';

// ---------------------------------------------------------------------------
// 7. AiSectionAdapter ("Nechte si pomoci s orientací")
// ---------------------------------------------------------------------------
export interface AiSectionProps {
  title?: string;
  subtitle?: string;
  disclaimer?: string;
  ctaText?: string;
  ctaUrl?: string;
  capabilitiesText?: string;
}

export const AiSectionAdapter: React.FC<AiSectionProps> = ({
  title = 'Nechte si pomoci s orientací',
  subtitle = 'AI průvodce',
  disclaimer = 'AI nenahrazuje advokáta ani soud. Je to nástroj pro orientaci, organizaci informací a přípravu.',
  ctaText = 'Vyzkoušet AI průvodce',
  ctaUrl = '/ai-guide',
  capabilitiesText = 'vytvořit stručné shrnutí\nvytáhnout důležité údaje\nvytvořit seznam otázek\nnajít související témata\npřipravit podklady\nporovnat informace v dokumentech\nvysvětlit složitý text srozumitelněji',
}) => {
  const safeUrl = sanitizeCtaUrl(ctaUrl);
  const caps = capabilitiesText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <section className="py-14 sm:py-20 bg-slate-900 text-white border-b border-slate-800 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-bold mb-4">
            <Brain className="w-4 h-4 text-amber-400" />
            <span>{subtitle}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-4">
            {title}
          </h2>
        </div>

        <div className="max-w-4xl mx-auto bg-slate-800/90 border border-slate-700/80 rounded-3xl p-6 sm:p-10 shadow-2xl">
          <h3 className="text-lg font-bold text-slate-200 mb-6">
            S čím vším vám AI průvodce pomůže:
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            {caps.map((cap, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3.5 bg-slate-900/60 rounded-xl border border-slate-700/50">
                <Sparkles className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-slate-200 font-medium capitalize">{cap}</span>
              </div>
            ))}
          </div>

          {disclaimer && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl mb-8 flex items-start gap-3 text-amber-200 text-xs leading-relaxed">
              <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <span>{disclaimer}</span>
            </div>
          )}

          <div className="text-center">
            <a
              href={safeUrl}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-amber-400 text-slate-950 font-extrabold shadow-lg hover:bg-amber-300 transition-all text-sm"
            >
              <span>{ctaText}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
