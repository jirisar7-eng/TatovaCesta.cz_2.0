import React, { useEffect, useState } from 'react';
import {
  LOADING_TIPS,
  LOADING_TIP_DELAY_MS,
  LOADING_TIP_ROTATE_MS,
  LOADING_LONG_MS,
} from './loadingTips';

// Načítací obrazovka ve vzhledu portálu (barvy, typografie, logo,
// zaoblení jako web), světlá i tmavá podle nastavení uživatele
// (třída .dark) a systému. Tip na skutečnou funkci se ukáže vždy,
// když načítání trvá déle než krátký okamžik, a střídá se pomalu.
// Při dlouhém načítání pravdivě řekne, že to trvá déle, a nabídne
// obnovení — nikdy se nezasekne bez východiska.

export const LoadingScreen: React.FC<{ label?: string }> = ({
  label = 'Načítáme Táta má právo…',
}) => {
  const [tipIndex, setTipIndex] = useState(() =>
    Math.floor(Math.random() * LOADING_TIPS.length),
  );
  const [tipVisible, setTipVisible] = useState(false);
  const [longLoading, setLongLoading] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const showTimer = setTimeout(() => setTipVisible(true), LOADING_TIP_DELAY_MS);
    const longTimer = setTimeout(() => setLongLoading(true), LOADING_LONG_MS);
    // Při omezeném pohybu tip nestřídáme — jeden klidný tip stačí.
    const rotate = reduced
      ? null
      : setInterval(
          () => setTipIndex((i) => (i + 1) % LOADING_TIPS.length),
          LOADING_TIP_ROTATE_MS,
        );
    return () => {
      clearTimeout(showTimer);
      clearTimeout(longTimer);
      if (rotate) clearInterval(rotate);
    };
  }, []);

  const tip = LOADING_TIPS[tipIndex];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Načítání aplikace Táta má právo"
      className="flex min-h-[70vh] items-center justify-center bg-slate-50 p-4 dark:bg-slate-900"
    >
      <div className="w-full max-w-[400px] rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8 dark:border-slate-700 dark:bg-slate-800">
        <img
          src="/images/logo.webp"
          alt=""
          width={64}
          height={64}
          className="mx-auto mb-4 h-16 w-16 rounded-2xl object-cover"
        />
        <h1 className="font-serif text-2xl font-bold text-slate-900 dark:text-slate-50">
          Táta má právo
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Připravujeme obsah portálu
        </p>

        <div
          className={`mt-5 min-h-[96px] rounded-2xl border border-blue-100 bg-blue-50 p-4 transition-opacity duration-300 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 ${
            tipVisible ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden={!tipVisible}
        >
          <p className="text-sm font-bold tracking-wide text-blue-900 uppercase dark:text-blue-300">
            Tip na funkci portálu
          </p>
          <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-50">
            {tip.title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {tip.desc}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-center gap-3">
          <span
            aria-hidden="true"
            className="h-5 w-5 shrink-0 animate-spin rounded-full border-[3px] border-blue-200 border-t-blue-900 motion-reduce:animate-none dark:border-slate-600 dark:border-t-blue-300"
          />
          <span className="text-sm font-medium text-slate-900 dark:text-slate-50">
            {longLoading ? 'Načítání trvá déle než obvykle…' : label}
          </span>
        </div>

        {longLoading && (
          <div className="mt-4 space-y-3">
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Může jít o pomalé připojení. Zkuste stránku obnovit; když potíže
              trvají, zkuste to prosím za chvíli znovu.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] w-full cursor-pointer rounded-xl bg-blue-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
            >
              Obnovit stránku
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
