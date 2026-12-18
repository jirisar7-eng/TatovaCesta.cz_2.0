import React from 'react';
import {
  HeartHandshake,
  ChevronRight,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// 2. ProcessTimelineAdapter ("Vaše dítě. Vaše péče. Vaše práva.")
// ---------------------------------------------------------------------------
export interface TimelineStep {
  stepNumber?: string;
  title: string;
  description: string;
}

export interface ProcessTimelineProps {
  title?: string;
  subtitle?: string;
  description?: string;
  steps?: TimelineStep[];
}

export const ProcessTimelineAdapter: React.FC<ProcessTimelineProps> = ({
  title = 'Vaše dítě. Vaše péče. Vaše práva.',
  subtitle = 'Portál, který spojuje informace, dokumenty a praktickou pomoc.',
  description = 'Táta má právo není jen databáze článků. Je to nástroj, který má otci pomoci projít celou cestou:',
  steps = [],
}) => {
  return (
    <section className="py-14 sm:py-20 bg-slate-900 text-white w-full border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-400/30 text-blue-300 text-xs font-semibold mb-4">
            <HeartHandshake className="w-4 h-4 text-blue-400" />
            <span>Komplexní proces</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-4">
            {title}
          </h2>
          {subtitle && (
            <p className="text-lg text-slate-300 font-medium mb-4">
              {subtitle}
            </p>
          )}
          {description && (
            <p className="text-sm text-slate-400 max-w-2xl mx-auto leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {/* Process Timeline */}
        <div className="relative">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className="relative bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between hover:border-blue-500/50 transition-all"
              >
                <div>
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center mb-3">
                    {step.stepNumber || idx + 1}
                  </div>
                  <h3 className="font-bold text-white text-base mb-1">
                    {step.title}
                  </h3>
                  {step.description && (
                    <p className="text-xs text-slate-400 leading-normal">
                      {step.description}
                    </p>
                  )}
                </div>
                {idx < steps.length - 1 && (
                  <div className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 z-10 text-slate-500">
                    <ChevronRight className="w-5 h-5" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
