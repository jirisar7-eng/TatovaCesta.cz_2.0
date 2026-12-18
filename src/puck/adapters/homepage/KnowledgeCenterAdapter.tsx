import React from 'react';
import {
  ArrowRight,
  ChevronRight,
  ArrowDown,
} from 'lucide-react';
import { sanitizeCtaUrl } from '../utils';

// ---------------------------------------------------------------------------
// 8. KnowledgeCenterAdapter ("Ověřené informace místo chaosu")
// ---------------------------------------------------------------------------
export interface KnowledgeCenterProps {
  title?: string;
  text?: string;
  ctaText?: string;
  ctaUrl?: string;
}

export const KnowledgeCenterAdapter: React.FC<KnowledgeCenterProps> = ({
  title = 'Ověřené informace místo chaosu',
  text = 'Cílem je, aby otec nemusel hledat odpověď na deseti různých místech.',
  ctaText = 'Prozkoumat znalostní centrum',
  ctaUrl = '/legal-wiki',
}) => {
  const safeUrl = sanitizeCtaUrl(ctaUrl);

  const funnelSteps = [
    { name: 'České právní předpisy', url: '/state-laws' },
    { name: 'Soudní judikatura', url: '/judikatura' },
    { name: 'Odborné studie', url: '/knihovna-studii' },
    { name: 'Praktické návody', url: '/user-manual' },
    { name: 'Formuláře', url: '/centrum-formularu' },
    { name: 'Vlastní případ uživatele', url: '/user-portal' },
  ];

  return (
    <section className="py-14 sm:py-20 bg-white border-b border-slate-200 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            {title}
          </h2>
          {text && (
            <p className="text-base sm:text-lg text-slate-600 font-medium">
              {text}
            </p>
          )}
        </div>

        {/* Funnel Flow */}
        <div className="max-w-3xl mx-auto mb-12">
          <div className="flex flex-col items-center space-y-3">
            {funnelSteps.map((step, idx) => (
              <React.Fragment key={idx}>
                <a
                  href={sanitizeCtaUrl(step.url)}
                  className="w-full sm:w-4/5 p-4 rounded-2xl bg-slate-50 hover:bg-blue-900 hover:text-white border border-slate-200 text-center font-bold text-slate-800 text-sm sm:text-base shadow-2xs hover:shadow-md transition-all flex items-center justify-between px-6"
                >
                  <span className="w-6 text-xs text-slate-400 font-mono">{idx + 1}.</span>
                  <span>{step.name}</span>
                  <ChevronRight className="w-4 h-4 opacity-60" />
                </a>
                {idx < funnelSteps.length - 1 && (
                  <ArrowDown className="w-4 h-4 text-blue-600 animate-bounce" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="text-center">
          <a
            href={safeUrl}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-900 text-white font-bold shadow-md hover:bg-blue-950 transition-all text-sm"
          >
            <span>{ctaText}</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  );
};
