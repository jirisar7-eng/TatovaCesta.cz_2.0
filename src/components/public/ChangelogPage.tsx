import React, { useMemo, useState } from 'react';
import { SeoHead } from './SeoHead';
import { CheckCircle2, History, Search, ShieldCheck, ArrowRight } from 'lucide-react';
import {
  CHANGELOG_ALIASES,
  CHANGELOG_NOTES,
  CHANGELOG_PATH,
  CHANGELOG_RELEASES,
  changelogFeatureCount,
} from '../../config/changelog';
import { APP_VERSION } from '../../config/appVersion';

interface ChangelogPageProps {
  onNavigate?: (path: string) => void;
}

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Veřejný changelog (/changelog) — viditelný každému i bez přihlášení.
// Jedno téma: co portál umí a co se v jednotlivých verzích změnilo.
export const ChangelogPage: React.FC<ChangelogPageProps> = ({ onNavigate }) => {
  const [query, setQuery] = useState('');
  const totalFeatures = changelogFeatureCount();

  const releases = useMemo(() => {
    const needle = normalize(query.trim());
    if (!needle) return CHANGELOG_RELEASES;
    return CHANGELOG_RELEASES.map((release) => ({
      ...release,
      groups: release.groups
        .map((group) => ({
          ...group,
          items: group.items.filter(
            (item) =>
              normalize(item).includes(needle) || normalize(group.title).includes(needle),
          ),
        }))
        .filter((group) => group.items.length > 0),
    })).filter((release) => release.groups.length > 0);
  }, [query]);

  const shownFeatures = releases.reduce(
    (sum, release) =>
      sum + release.groups.reduce((groupSum, group) => groupSum + group.items.length, 0),
    0,
  );

  return (
    <div className="py-10 max-w-3xl mx-auto px-4 sm:px-6 space-y-8 animate-in fade-in duration-500">
      <SeoHead
        title="Changelog — historie verzí a všech funkcí"
        description="Veřejný changelog portálu Táta má právo: přehled všech funkcí podle oblastí a změny v jednotlivých verzích."
        canonicalPath={CHANGELOG_PATH}
      />

      {/* Hlavička stránky */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white rounded-3xl p-6 sm:p-10 shadow-xl space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 font-bold text-sm">
          <History className="w-4 h-4" aria-hidden="true" />
          <span>Aktuální verze {APP_VERSION}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
          Changelog — co portál umí
        </h1>
        <p className="text-base text-slate-300 leading-relaxed">
          Přehled všech funkcí portálu Táta má právo podle oblastí a změny
          v jednotlivých verzích. Celkem {totalFeatures} položek. Stránka je
          veřejná, přihlášení není potřeba.
        </p>
        <div className="relative">
          <Search
            className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Hledat funkci, např. CoParent, offline, notifikace…"
            aria-label="Hledat funkci v changelogu"
            className="w-full min-h-[44px] pl-12 pr-4 py-3 rounded-xl bg-white text-slate-900 text-base placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          />
        </div>
        {query.trim() && (
          <p className="text-sm text-blue-200" role="status">
            Nalezeno {shownFeatures} položek pro „{query.trim()}“.
          </p>
        )}
      </div>

      {/* Verze a funkce */}
      {releases.length === 0 && (
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
          <p className="text-base text-slate-700 leading-relaxed">
            Pro hledaný výraz jsme žádnou funkci nenašli. Zkuste kratší slovo,
            například „spis“, „chat“ nebo „dokumenty“.
          </p>
        </section>
      )}

      {releases.map((release) => (
        <section
          key={release.version}
          aria-labelledby={`changelog-${release.version}`}
          className="space-y-5"
        >
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h2
                id={`changelog-${release.version}`}
                className="text-2xl font-black text-slate-900"
              >
                Verze {release.version}
              </h2>
              <span className="px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 font-bold text-sm">
                {release.date}
              </span>
            </div>
            <p className="text-lg font-bold text-slate-800">{release.title}</p>
            <p className="text-base text-slate-700 leading-relaxed">{release.summary}</p>
          </div>

          {release.groups.map((group) => (
            <div
              key={`${release.version}-${group.title}`}
              className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4"
            >
              <h3 className="text-xl font-black text-slate-900">{group.title}</h3>
              <ul className="space-y-3">
                {group.items.map((item) => (
                  <li key={item} className="flex gap-3 text-base text-slate-800 leading-relaxed">
                    <CheckCircle2
                      className="w-5 h-5 mt-0.5 flex-shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}

      {/* Hranice — pravdivě, bez přikrášlování */}
      <section
        aria-labelledby="changelog-hranice"
        className="bg-amber-50 rounded-3xl p-6 sm:p-8 border border-amber-200 space-y-4"
      >
        <h2
          id="changelog-hranice"
          className="text-2xl font-black text-slate-900 flex items-center gap-3"
        >
          <ShieldCheck className="w-7 h-7 text-amber-600" aria-hidden="true" />
          Co je dobré vědět
        </h2>
        <ul className="space-y-3">
          {CHANGELOG_NOTES.map((line) => (
            <li key={line} className="text-base text-slate-800 leading-relaxed flex gap-3">
              <span
                aria-hidden="true"
                className="mt-2 w-2 h-2 rounded-full bg-amber-500 flex-shrink-0"
              />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Další čtení */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={() => onNavigate?.('/novinky')}
          className="min-h-[44px] flex-1 px-5 py-3 bg-white hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 text-slate-900 font-bold rounded-xl border border-slate-200 inline-flex items-center justify-center gap-2"
        >
          <span>Novinky portálu</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.('/projekty')}
          className="min-h-[44px] flex-1 px-5 py-3 bg-white hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 text-slate-900 font-bold rounded-xl border border-slate-200 inline-flex items-center justify-center gap-2"
        >
          <span>Projekty Synthesis</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.('/sofie')}
          className="min-h-[44px] flex-1 px-5 py-3 bg-white hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 text-slate-900 font-bold rounded-xl border border-slate-200 inline-flex items-center justify-center gap-2"
        >
          <span>Profil Sofie</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Alias adresy pro přehlednost v patičce stránky */}
      <p className="text-sm text-slate-500 text-center">
        Tuto stránku najdete také na adresách{' '}
        {CHANGELOG_ALIASES.filter((alias) => `/${alias}` !== CHANGELOG_PATH)
          .map((alias) => `/${alias}`)
          .join(' a ')}
        .
      </p>
    </div>
  );
};
