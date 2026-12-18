import React from 'react';
import { ArrowRight } from 'lucide-react';
import { sanitizeCtaUrl } from '../utils';
import { getIconComponent } from './getIconComponent';

// ---------------------------------------------------------------------------
// 4. LifeSituationsGridAdapter ("Řešte svou situaci podle toho, co právě prožíváte")
// ---------------------------------------------------------------------------
export interface SituationGridCard {
  title: string;
  description: string;
  ctaText?: string;
  ctaUrl?: string;
  icon?: string;
  active?: string | boolean;
}

export interface LifeSituationsGridProps {
  title?: string;
  subtitle?: string;
  situations?: SituationGridCard[];
}

export const LifeSituationsGridAdapter: React.FC<LifeSituationsGridProps> = ({
  title = 'Řešte svou situaci podle toho, co právě prožíváte',
  subtitle = 'Vyberte konkrétní téma pro okamžité informace a návody.',
  situations = [],
}) => {
  const visible = situations.filter((s) => s.active !== 'false' && s.active !== false);

  return (
    <section className="py-14 sm:py-20 bg-white border-b border-slate-200 w-full">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {visible.map((item, idx) => {
            const IconComp = getIconComponent(item.icon);
            const safeUrl = sanitizeCtaUrl(item.ctaUrl || '#');
            return (
              <a
                key={idx}
                href={safeUrl}
                className="group p-5 bg-slate-50 hover:bg-blue-900 text-slate-900 hover:text-white rounded-2xl border border-slate-200/80 hover:border-blue-900 shadow-2xs transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-900 group-hover:bg-blue-800 group-hover:text-white flex items-center justify-center mb-4 transition-colors">
                    <IconComp className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base mb-2 group-hover:text-white transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 group-hover:text-blue-100 leading-relaxed mb-4 transition-colors">
                    {item.description}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 group-hover:text-amber-300 pt-2 transition-colors">
                  <span>{item.ctaText || 'Zobrazit téma'}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
