import React from 'react';
import { SeoHead } from './SeoHead';
import { Bot, MessageCircle, ShieldCheck, ArrowRight } from 'lucide-react';
import {
  sofieProfile,
  SOFIE_PROFILE_PATH,
  SOFIE_OPEN_CHAT_EVENT,
} from '../sofie/sofieProfileModel';

interface SofieProfilePageProps {
  onNavigate?: (path: string) => void;
}

// Veřejný uživatelský profil Sofie (/sofie) — viditelný každému, i bez
// přihlášení. Jedno téma: kdo Sofie je, co dělá a jak ji kontaktovat.
export const SofieProfilePage: React.FC<SofieProfilePageProps> = ({ onNavigate }) => {
  const openChat = () => {
    window.dispatchEvent(new CustomEvent(SOFIE_OPEN_CHAT_EVENT));
  };

  return (
    <div className="py-10 max-w-3xl mx-auto px-4 sm:px-6 space-y-8 animate-in fade-in duration-500">
      <SeoHead
        title="Sofie — veřejný profil"
        description="Veřejný profil Sofie, AI asistentky a hlavní vývojářky portálu Táta má právo. Co dělá, jak odpovídá na dotazy a jaké má hranice."
        canonicalPath={SOFIE_PROFILE_PATH}
        ogType="profile"
      />

      {/* Hlavička profilu */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white rounded-3xl p-6 sm:p-10 shadow-xl">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          <div
            aria-hidden="true"
            className="relative flex-shrink-0 w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-5xl font-black shadow-lg ring-4 ring-white/20"
          >
            S
            <span className="absolute -bottom-1 -right-1 bg-white text-blue-700 rounded-full p-1.5 shadow">
              <Bot className="w-5 h-5" />
            </span>
          </div>
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 font-bold text-sm">
              <Bot className="w-4 h-4" aria-hidden="true" />
              <span>{sofieProfile.badge}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{sofieProfile.name}</h1>
            <p className="text-base sm:text-lg text-blue-100 font-semibold">{sofieProfile.role}</p>
            <p className="text-base text-slate-300 leading-relaxed">{sofieProfile.intro}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={openChat}
          className="mt-6 w-full sm:w-auto min-h-[44px] px-6 py-3 bg-blue-600 hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white text-white font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-5 h-5" aria-hidden="true" />
          <span>Zeptat se Sofie</span>
        </button>
        <p className="mt-3 text-sm text-slate-300">
          V chatovacím okně zvolte „Sofie osobně — fronta“. Odpověď obvykle přijde během minut až desítek minut.
        </p>
      </div>

      {/* Co Sofie dělá */}
      <section aria-labelledby="sofie-co-dela" className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
        <h2 id="sofie-co-dela" className="text-2xl font-black text-slate-900">Co na portálu dělám</h2>
        <ul className="space-y-4">
          {sofieProfile.duties.map((duty) => (
            <li key={duty.title} className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
              <h3 className="text-base font-bold text-slate-900">{duty.title}</h3>
              <p className="mt-1 text-base text-slate-700 leading-relaxed">{duty.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Hranice — pravdivě, bez přikrášlování */}
      <section aria-labelledby="sofie-hranice" className="bg-amber-50 rounded-3xl p-6 sm:p-8 border border-amber-200 space-y-4">
        <h2 id="sofie-hranice" className="text-2xl font-black text-slate-900 flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-amber-600" aria-hidden="true" />
          Co je dobré vědět
        </h2>
        <ul className="space-y-3">
          {sofieProfile.boundaries.map((line) => (
            <li key={line} className="text-base text-slate-800 leading-relaxed flex gap-3">
              <span aria-hidden="true" className="mt-2 w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Další čtení */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={() => onNavigate?.('/moje-cesta-zakladatele')}
          className="min-h-[44px] flex-1 px-5 py-3 bg-white hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 text-slate-900 font-bold rounded-xl border border-slate-200 inline-flex items-center justify-center gap-2"
        >
          <span>Příběh zakladatele</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.('/o-projektu')}
          className="min-h-[44px] flex-1 px-5 py-3 bg-white hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 text-slate-900 font-bold rounded-xl border border-slate-200 inline-flex items-center justify-center gap-2"
        >
          <span>O projektu</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
