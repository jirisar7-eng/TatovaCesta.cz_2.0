import React from 'react';

// ---------------------------------------------------------------------------
// 9. PrincipleSectionAdapter ("Co je důležité? / Dítě není předmět sporu.")
// ---------------------------------------------------------------------------
export interface PrincipleSectionProps {
  title?: string;
  highlightTitle?: string;
  body?: string;
}

export const PrincipleSectionAdapter: React.FC<PrincipleSectionProps> = ({
  title = 'Co je důležité?',
  highlightTitle = 'Dítě není předmět sporu.',
  body = 'Rozchod rodičů je situace dospělých.\n\nPro dítě je ale zásadní, aby mělo bezpečný vztah k oběma rodičům, pokud jsou oba rodiče schopni o něj řádně pečovat.\n\nProto nechceme stavět portál na boji:\notec proti matce\n\nale na principu:\ndítě + oba rodiče + odpovědná péče',
}) => {
  const paragraphs = body.split('\n\n');

  return (
    <section className="py-16 sm:py-24 bg-gradient-to-b from-blue-50 to-slate-100 border-b border-slate-200 w-full">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <span className="text-xs font-bold uppercase tracking-widest text-blue-900 bg-blue-100 px-3 py-1 rounded-full border border-blue-200">
          {title}
        </span>

        <h2 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight my-6">
          „{highlightTitle}“
        </h2>

        <div className="space-y-4 text-base sm:text-xl text-slate-700 leading-relaxed max-w-2xl mx-auto font-medium">
          {paragraphs.map((p, idx) => (
            <p key={idx} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
};
