import React from 'react';
import { ArrowRight } from 'lucide-react';
import { sanitizeCtaUrl } from '../utils';

// ---------------------------------------------------------------------------
// 10. CtaGridAdapter ("Začněte tam, kde právě jste")
// ---------------------------------------------------------------------------
export interface CtaButtonItem {
  text: string;
  url: string;
}

export interface CtaGridProps {
  title?: string;
  buttons?: CtaButtonItem[];
}

export const CtaGridAdapter: React.FC<CtaGridProps> = ({
  title = 'Začněte tam, kde právě jste',
  buttons = [],
}) => {
  return (
    <section className="py-14 sm:py-20 bg-white border-b border-slate-200 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 max-w-4xl mx-auto">
          {buttons.map((btn, idx) => {
            const safeUrl = sanitizeCtaUrl(btn.url || '#');
            return (
              <a
                key={idx}
                href={safeUrl}
                className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-blue-900 text-slate-900 hover:text-white font-bold text-sm border border-slate-200 hover:border-blue-900 shadow-2xs hover:shadow-md transition-all flex items-center gap-2"
              >
                <span>{btn.text}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
