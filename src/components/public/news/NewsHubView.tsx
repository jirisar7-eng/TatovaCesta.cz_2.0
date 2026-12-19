import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import { SeoHead } from '../SeoHead';
import { Newspaper, Calendar, ExternalLink, Search, Filter, Tag } from 'lucide-react';

interface NewsItem {
  id: string;
  title: string;
  summary: string;
  date: string;
  category: string;
  source?: string;
  url?: string;
  tags: string[];
}

export const NewsHubView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [newsData, setNewsData] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const response = await apiFetch('/api/news');
        if (response.ok) {
          const data = await response.json();
          setNewsData(Array.isArray(data) ? data : []);
        } else {
          setLoadError('Novinky se nepodařilo načíst. Zkuste to prosím znovu později.');
        }
      } catch (error) {
        console.error('Failed to fetch news', error);
        setLoadError('Novinky se nepodařilo načíst. Zkuste to prosím znovu později.');
      } finally {
        setLoading(false);
      }
    };
    fetchNews();
  }, []);

  const filteredNews = newsData.filter(news => {
    const matchesSearch = news.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          news.summary.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'all' || news.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-[var(--color-background,#f8fafc)] pb-20">
      <SeoHead
        title="Novinky & Aktuality | Táta má právo"
        description="Sledujte nejnovější legislativní změny, přelomovou judikaturu a novinky v projektu Táta má právo."
        canonicalPath="/novinky"
      />
      <div className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-14 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-2 text-xs text-amber-400 font-bold uppercase tracking-wider mb-3">
            <Newspaper className="w-4 h-4" />
            <span>Informační servis</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-4">
            Novinky & Aktuality
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">
            Legislativní změny, nová judikatura, výzkumy a aktualizace nástrojů projektu. Zůstaňte v obraze.
          </p>
        </div>
      </div>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 -mt-6 relative z-10">
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-4 sm:p-6 mb-8 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Hledat v novinkách..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            {['all', 'legislativa', 'judikatura', 'projekt', 'studie'].map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  activeCategory === cat 
                    ? 'bg-blue-900 text-white' 
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? 'Všechny' : cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          {loading ? (
             <div className="text-center py-20 bg-white rounded-3xl border border-slate-200">
               <p className="text-slate-500 font-bold">Načítám novinky...</p>
             </div>
          ) : loadError ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-rose-200">
              <Newspaper className="w-12 h-12 text-rose-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-rose-800">Novinky se nepodařilo načíst</h3>
              <p className="text-slate-500 text-sm mt-2">{loadError}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 px-5 py-2.5 bg-blue-900 text-white font-bold text-xs rounded-xl hover:bg-blue-950 transition-colors"
              >
                Načíst znovu
              </button>
            </div>
          ) : filteredNews.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-slate-200">
              <Newspaper className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-900">Žádné novinky nenalezeny</h3>
              <p className="text-slate-500 text-sm mt-2">Zkuste upravit vyhledávání nebo filtry.</p>
            </div>
          ) : (
            filteredNews.map(news => (
              <article key={news.id} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm hover:shadow-md transition-shadow group">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(news.date).toLocaleDateString('cs-CZ')}
                    </span>
                    <span className={`px-3 py-1 rounded-full font-bold uppercase tracking-wider text-[10px] ${
                      news.category === 'legislativa' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                      news.category === 'judikatura' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      news.category === 'studie' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}>
                      {news.category}
                    </span>
                  </div>
                  {news.source && (
                    <span className="text-[11px] font-semibold text-slate-400 border border-slate-100 bg-slate-50 px-2.5 py-1 rounded-lg">
                      Zdroj: {news.source}
                    </span>
                  )}
                </div>
                
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-3 group-hover:text-blue-700 transition-colors">
                  {news.url ? <a href={news.url} {...(news.url.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{news.title}</a> : news.title}
                </h2>
                
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
                  {news.summary}
                </p>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-6 border-t border-slate-100">
                  <div className="flex flex-wrap gap-2">
                    {(Array.isArray(news.tags) ? news.tags : []).map(tag => (
                      <span key={tag} className="flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                        <Tag className="w-3 h-3 text-slate-400" />
                        {tag}
                      </span>
                    ))}
                  </div>
                  {news.url && (
                    <a href={news.url} {...(news.url.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="flex items-center gap-2 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-xl">
                      Přečíst celý článek {news.url.startsWith('http') && <ExternalLink className="w-3.5 h-3.5" />}
                    </a>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
