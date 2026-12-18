import React, { useEffect, useState } from 'react';
import { Article } from '../../types';
import { ArticleCard } from './ArticleCard';
import { fetchCmsPublic } from '../../lib/cmsCache';

export const ArticlesSection: React.FC<{ onNavigate?: (path: string) => void; asPage?: boolean }> = ({ onNavigate, asPage = false }) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    fetchCmsPublic('/api/cms/articles')
      .then((data) => {
        setArticles(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error('Error loading articles:', err);
        setLoadError('Články se nepodařilo načíst. Zkuste to prosím znovu později.');
      })
      .finally(() => setLoading(false));
  }, []);

  const Heading = asPage ? 'h1' : 'h2';

  return (
    <section id="poradna" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
        <div>
          <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block mb-1">
            Praktické články & Rady
          </span>
          <Heading className="text-3xl font-extrabold text-[var(--color-heading,#0f172a)] tracking-tight">
            Články a průvodce pro rodiče
          </Heading>
        </div>
        <p className="text-sm text-slate-600 max-w-md mt-2 md:mt-0">
          Praktické rady pro každodenní rodičovství, komunikaci s druhým rodičem a zvládání náročných situací.
        </p>
      </div>

      {loading ? (
        <p className="text-center text-slate-500 font-bold py-12">Načítám články…</p>
      ) : loadError ? (
        <div className="text-center py-12 bg-white rounded-3xl border border-rose-200">
          <p className="text-rose-700 font-bold">{loadError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-5 py-2.5 bg-blue-900 text-white font-bold text-xs rounded-xl hover:bg-blue-950 transition-colors"
          >
            Načíst znovu
          </button>
        </div>
      ) : articles.length === 0 ? (
        <p className="text-center text-slate-500 font-bold py-12">Zatím tu nejsou žádné články.</p>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {articles.map((art) => (
          <ArticleCard
            key={art.id}
            article={art}
            onNavigate={onNavigate}
          />
        ))}
      </div>
      )}
    </section>
  );
};
