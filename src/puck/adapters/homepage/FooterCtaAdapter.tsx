import React from 'react';
import { ArrowRight } from 'lucide-react';
import { sanitizeCtaUrl } from '../utils';

// ---------------------------------------------------------------------------
// 11. FooterCtaAdapter ("Táta má právo" Footer Section)
// ---------------------------------------------------------------------------
export interface FooterCtaProps {
  title?: string;
  subtitle?: string;
  text?: string;
  legalDisclaimer?: string;
  ctaText?: string;
  ctaUrl?: string;
}

export const FooterCtaAdapter: React.FC<FooterCtaProps> = ({
  title = 'Táta má právo',
  subtitle = 'Informace. Nástroje. Orientace. Podpora.',
  text = 'Projekt vzniká s cílem pomáhat rodičům lépe se orientovat v situacích spojených s rozchodem, péčí o dítě a opatrovnickým řízením.',
  legalDisclaimer = 'Informace na portálu mají informační charakter a nenahrazují individuální právní služby.',
  ctaText = 'Začít',
  ctaUrl = '/sos-plan',
}) => {
  const safeUrl = sanitizeCtaUrl(ctaUrl);

  return (
    <section className="py-16 sm:py-20 bg-slate-950 text-white w-full">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-2">
          {title}
        </h2>
        {subtitle && (
          <p className="text-base sm:text-lg text-blue-400 font-bold mb-6">
            {subtitle}
          </p>
        )}
        {text && (
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed mb-8">
            {text}
          </p>
        )}

        <div className="mb-10">
          <a
            href={safeUrl}
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-blue-600 text-white font-extrabold shadow-lg hover:bg-blue-500 transition-all text-sm"
          >
            <span>{ctaText}</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        {legalDisclaimer && (
          <p className="text-xs text-slate-500 max-w-xl mx-auto border-t border-slate-900 pt-6">
            ⚖️ {legalDisclaimer}
          </p>
        )}
      </div>
    </section>
  );
};
