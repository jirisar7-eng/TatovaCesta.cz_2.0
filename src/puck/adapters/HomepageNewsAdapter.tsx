import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Newspaper } from 'lucide-react';
import type { Article } from '../../types';
import { fetchCmsPublic } from '../../lib/cmsCache';
import {
  HOMEPAGE_NEWS_GROUPS,
  firstNonEmptyHomepageNewsGroup,
  groupHomepageArticles,
  type HomepageNewsGroupId,
} from './homepageNewsModel';

export interface HomepageNewsAdapterProps {
  title?: string;
  subtitle?: string;
  limitPerGroup?: number;
}

export const HomepageNewsAdapter: React.FC<HomepageNewsAdapterProps> = ({
  title = 'Novinky',
  subtitle = 'Vývoj portálu, novinky v tématech, právo i komunita přehledně na jednom místě.',
  limitPerGroup = 3,
}) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState<HomepageNewsGroupId>('vyvoj');
  const [groupChosen, setGroupChosen] = useState(false);

  useEffect(() => {
    let active = true;
    fetchCmsPublic('/api/cms/articles')
      .then((data) => {
        if (!active) return;
        setArticles(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setError('Novinky se nepodařilo načíst.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const groups = useMemo(
    () => groupHomepageArticles(articles, limitPerGroup),
    [articles, limitPerGroup],
  );

  useEffect(() => {
    if (!loading && !groupChosen) setActiveGroup(firstNonEmptyHomepageNewsGroup(groups));
  }, [groups, groupChosen, loading]);

  const active = HOMEPAGE_NEWS_GROUPS.find((group) => group.id === activeGroup) || HOMEPAGE_NEWS_GROUPS[0];
  const visibleArticles = groups[activeGroup];

  return (
    <section aria-labelledby="homepage-news-title" className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
            <Newspaper className="h-4 w-4" aria-hidden="true" /> Aktuálně
          </span>
          <h2 id="homepage-news-title" className="text-3xl font-extrabold tracking-tight text-[var(--color-heading,#0f172a)]">
            {title}
          </h2>
          {subtitle && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{subtitle}</p>}
        </div>
        <a href="/novinky" className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-950 md:self-auto">
          Všechny novinky <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <div role="tablist" aria-label="Kategorie novinek" className="mb-3 flex gap-2 overflow-x-auto pb-2">
        {HOMEPAGE_NEWS_GROUPS.map((group) => {
          const selected = group.id === activeGroup;
          return (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => { setActiveGroup(group.id); setGroupChosen(true); }}
              className={`min-h-11 shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition-colors ${selected ? 'border-blue-900 bg-blue-900 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-800'}`}
            >
              {group.label} <span className={selected ? 'text-blue-200' : 'text-slate-400'}>({groups[group.id].length})</span>
            </button>
          );
        })}
      </div>
      <p className="mb-6 text-sm text-slate-600">{active.description}</p>

      {loading ? (
        <p className="rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center text-sm font-semibold text-slate-500">Načítám novinky…</p>
      ) : error ? (
        <div className="rounded-3xl border border-rose-200 bg-white px-6 py-10 text-center">
          <p className="font-bold text-rose-700">{error}</p>
          <a href="/novinky" className="mt-3 inline-flex min-h-11 items-center font-bold text-blue-700 hover:underline">Otevřít stránku novinek</a>
        </div>
      ) : visibleArticles.length === 0 ? (
        <p className="rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center text-sm font-semibold text-slate-500">
          V kategorii „{active.label}“ zatím nejsou žádné články.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {visibleArticles.map((article) => {
            const date = article.updatedAt || article.createdAt;
            return (
              <article key={article.slug || article.id} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="rounded-md bg-blue-50 px-2.5 py-1 font-bold text-blue-700">{article.category || active.label}</span>
                  {date && (
                    <time dateTime={date} className="flex items-center gap-1 font-medium text-slate-500">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      {new Date(date).toLocaleDateString('cs-CZ')}
                    </time>
                  )}
                </div>
                <h3 className="mb-2 line-clamp-2 text-xl font-bold leading-snug text-slate-900">{article.title}</h3>
                {article.summary && <p className="mb-5 line-clamp-3 text-sm leading-relaxed text-slate-600">{article.summary}</p>}
                <a href={`/clanky/${article.slug || article.id}`} className="mt-auto inline-flex min-h-11 items-center gap-2 self-start font-bold text-blue-700 hover:text-blue-900 hover:underline">
                  Číst článek <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
