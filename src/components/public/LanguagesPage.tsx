import React, { useEffect, useState } from 'react';
import { SeoHead } from './SeoHead';
import { Globe, PhoneCall, Heart, ListChecks, Mail, Info } from 'lucide-react';
import { LANGUAGES, LANGUAGE_STORAGE_KEY, getLanguage } from '../../config/languages';

interface LanguagesPageProps {
  onNavigate?: (path: string) => void;
}

// Jazyky pro národnosti žijící v ČR (/jazyky, alias /languages) —
// základní informace v jazycích největších komunit v ČR. Celý portál
// zůstává český, stránka to pravdivě říká v každém jazyce.
export const LanguagesPage: React.FC<LanguagesPageProps> = ({ onNavigate }) => {
  const [code, setCode] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved) return getLanguage(saved).code;
      const browser = (navigator.language || 'cs').split('-')[0];
      return getLanguage(browser).code;
    } catch {
      return 'cs';
    }
  });
  const lang = getLanguage(code);

  useEffect(() => {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang.code);
    } catch { /* úložiště může být nedostupné */ }
    document.documentElement.lang = lang.code;
    return () => { document.documentElement.lang = 'cs'; };
  }, [lang.code]);

  const go = (path: string) => (e: React.MouseEvent) => {
    if (onNavigate) { e.preventDefault(); onNavigate(path); }
  };

  return (
    <div className="py-10 max-w-3xl mx-auto px-4 sm:px-6 space-y-8 animate-in fade-in duration-500">
      <SeoHead
        title="Jazyky / Languages"
        description="Základní informace portálu Táta má právo v jazycích národností žijících v ČR: ukrajinština, slovenština, vietnamština, ruština, polština, němčina, angličtina a další."
        canonicalPath="/jazyky"
      />

      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight flex items-center gap-3">
          <Globe className="w-8 h-8 text-blue-700" aria-hidden="true" />
          Jazyky / Languages
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Vyberte si jazyk. Základní informace o pomoci pro rodiče v ČR najdete
          v jazycích největších komunit, které u nás žijí.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="group" aria-label="Výběr jazyka / Language selection">
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            aria-pressed={l.code === lang.code}
            onClick={() => setCode(l.code)}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              l.code === lang.code
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white text-slate-800 border-slate-300 hover:border-blue-500'
            }`}
          >
            {l.nativeName}
          </button>
        ))}
      </div>

      <article lang={lang.code} className="space-y-6">
        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-3">
          <h2 className="text-2xl font-black tracking-tight">{lang.title}</h2>
          <p className="text-base text-slate-700 leading-relaxed">{lang.intro}</p>
          <p className="text-sm text-slate-500 flex items-start gap-2">
            <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{lang.czechPortalNote}</span>
          </p>
        </section>

        <section className="bg-red-50 rounded-3xl border border-red-200 p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-black text-red-900 flex items-center gap-2">
            <PhoneCall className="w-5 h-5" aria-hidden="true" />
            {lang.crisisTitle}
          </h2>
          <p className="text-base text-red-900 leading-relaxed">{lang.crisisText}</p>
          <a
            href="tel:112"
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 bg-red-700 hover:bg-red-600 text-white font-black rounded-xl text-lg"
          >
            112
          </a>
        </section>

        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-3">
          <h2 className="text-xl font-black flex items-center gap-2">
            <Heart className="w-5 h-5 text-blue-700" aria-hidden="true" />
            {lang.childTitle}
          </h2>
          <p className="text-base text-slate-700 leading-relaxed">{lang.childText}</p>
        </section>

        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-3">
          <h2 className="text-xl font-black flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-blue-700" aria-hidden="true" />
            {lang.stepsTitle}
          </h2>
          <ol className="list-decimal pl-6 space-y-2 text-base text-slate-700 leading-relaxed">
            {lang.steps.map((s) => <li key={s}>{s}</li>)}
          </ol>
        </section>

        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-3">
          <p className="text-base text-slate-700 leading-relaxed flex items-start gap-2">
            <Mail className="w-5 h-5 mt-0.5 shrink-0 text-blue-700" aria-hidden="true" />
            <span>{lang.contactText}</span>
          </p>
          <a
            href="/kontakt"
            onClick={go('/kontakt')}
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 bg-blue-700 hover:bg-blue-600 text-white font-bold rounded-xl"
          >
            Kontakt / Contact
          </a>
          <p className="text-sm text-slate-500 leading-relaxed">{lang.disclaimer}</p>
        </section>
      </article>
    </div>
  );
};
