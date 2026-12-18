import React from 'react';
import { ArrowRight } from 'lucide-react';
import { sanitizeCtaUrl } from '../utils';
import { getIconComponent } from './getIconComponent';

// ---------------------------------------------------------------------------
// 1. SituationSelectorAdapter ("Nevíte, kde začít?")
// ---------------------------------------------------------------------------
export interface SituationCard {
  title: string;
  description: string;
  ctaText?: string;
  ctaUrl?: string;
  icon?: string;
  active?: string | boolean;
}

export interface SituationSelectorProps {
  id?: string;
  title?: string;
  subtitle?: string;
  cards?: SituationCard[];
}

export const SituationSelectorAdapter: React.FC<SituationSelectorProps> = ({
  id,
  title = 'Nevíte, kde začít?',
  subtitle = 'Vyberte, co právě řešíte.',
  cards = [],
}) => {
  const visibleCards = cards.filter((c) => c.active !== 'false' && c.active !== false);

  return (
    <section id={id} className="py-12 sm:py-16 bg-[var(--color-surface,#ffffff)] border-b border-[var(--color-border,#e2e8f0)] w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-heading,#0f172a)] tracking-tight mb-3">
            {title}
          </h2>
          {subtitle && (
            <p className="text-base sm:text-lg text-[var(--color-text,#475569)] font-medium">
              {subtitle}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleCards.map((card, idx) => {
            const IconComp = getIconComponent(card.icon);
            const safeUrl = sanitizeCtaUrl(card.ctaUrl || '#');
            return (
              <div
                key={idx}
                className="flex flex-col justify-between p-6 bg-slate-50 hover:bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all duration-200 group"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                    <IconComp className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">
                    {card.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    {card.description}
                  </p>
                </div>
                {card.ctaText && (
                  <a
                    href={safeUrl}
                    className="inline-flex items-center gap-2 text-sm font-bold text-blue-900 hover:text-blue-700 pt-2 transition-colors border-t border-slate-200/60"
                  >
                    <span>{card.ctaText}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
