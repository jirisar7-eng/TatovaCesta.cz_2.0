import React from 'react';
import { ArrowRight } from 'lucide-react';
import { sanitizeCtaUrl } from '../utils';
import { getIconComponent } from './getIconComponent';

// ---------------------------------------------------------------------------
// 3. FeatureGridAdapter ("Co můžete na portálu dělat?")
// ---------------------------------------------------------------------------
export interface FeatureItem {
  title: string;
  description: string;
  ctaText?: string;
  ctaUrl?: string;
  icon?: string;
  active?: string | boolean;
}

export interface FeatureGridProps {
  title?: string;
  subtitle?: string;
  features?: FeatureItem[];
}

export const FeatureGridAdapter: React.FC<FeatureGridProps> = ({
  title = 'Co můžete na portálu dělat?',
  subtitle = 'Nástroje a funkce pro každodenní oporu otce.',
  features = [],
}) => {
  const visibleFeatures = features.filter((f) => f.active !== 'false' && f.active !== false);

  return (
    <section className="py-14 sm:py-20 bg-[var(--color-background,#f8fafc)] border-b border-[var(--color-border,#e2e8f0)] w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            {title}
          </h2>
          {subtitle && (
            <p className="text-base sm:text-lg text-slate-600">
              {subtitle}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleFeatures.map((item, idx) => {
            const IconComp = getIconComponent(item.icon);
            const safeUrl = sanitizeCtaUrl(item.ctaUrl || '#');
            return (
              <div
                key={idx}
                className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-blue-900 flex items-center justify-center mb-4">
                    <IconComp className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    {item.description}
                  </p>
                </div>
                {item.ctaUrl && item.ctaText && (
                  <a
                    href={safeUrl}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:text-blue-700 transition-colors"
                  >
                    <span>{item.ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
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
