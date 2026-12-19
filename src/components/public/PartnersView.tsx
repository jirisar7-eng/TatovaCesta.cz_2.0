import React, { useEffect, useState } from 'react';
import { SeoHead } from './SeoHead';
import { PartnerBanners } from './PartnerBanners';
import { Handshake, ArrowUpRight, Building2, Newspaper } from 'lucide-react';

interface Partner { id: string; name: string; description: string; logoUrl?: string | null; websiteUrl?: string | null; type: string; order: number; }
interface Article { slug: string; title: string; summary?: string; category?: string; }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const PartnersView: React.FC = () => {
  const [partners, setPartners] = useState<Partner[] | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch('/api/partners').then(r => r.ok ? r.json() : Promise.reject()).then(d => setPartners(Array.isArray(d) ? d : [])).catch(() => setError(true));
    fetch('/api/cms/articles').then(r => r.ok ? r.json() : []).then(d => setArticles(Array.isArray(d) ? d.filter((a: Article) => norm(a.category || '').includes('partner')) : [])).catch(() => {});
  }, []);

  const articlesFor = (p: Partner) => articles.filter(a => norm(a.title).includes(norm(p.name.split(' ')[0])));

  return (
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      <SeoHead title="Sponzoři a partneři • Táta má právo" description="Sponzoři a partneři projektu Táta má právo a články o nich." canonicalPath="/partneri" />
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs uppercase tracking-wider">
          <Handshake className="w-4 h-4" /><span>Sponzoři a partneři</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900">Podporují nás</h1>
        <p className="text-sm md:text-base text-slate-600">Seznam vychází z evidence v administraci projektu. Popisy jsou převzaté z této evidence; konkrétní podmínky spolupráce zde neuvádíme, pokud nejsou doložené.</p>
      </div>

      {error && <p className="text-center text-rose-700 font-semibold">Seznam se nepodařilo načíst. Zkuste to prosím později.</p>}
      {!error && partners === null && <p className="text-center text-slate-500">Načítám sponzory a partnery…</p>}
      {partners !== null && partners.length === 0 && <p className="text-center text-slate-500">V evidenci zatím nejsou žádní aktivní sponzoři ani partneři.</p>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {(partners || []).map(p => (
          <article key={p.id} className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col shadow-sm">
            {p.logoUrl ? <img src={p.logoUrl} alt={p.name} className="h-12 w-auto object-contain mb-5 self-start" /> :
              <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center mb-5"><Building2 className="w-6 h-6 text-blue-600" /></div>}
            <h2 className="text-lg font-bold text-slate-900">{p.name}</h2>
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide mt-1">{p.type === 'SPONSOR' ? 'Sponzor' : 'Partner'}</span>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed flex-1">{p.description}</p>
            {articlesFor(p).map(a => (
              <a key={a.slug} href={`/clanky/${a.slug}`} className="mt-4 flex gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900">
                <Newspaper className="w-4 h-4 shrink-0 mt-0.5" /><span>{a.title}</span>
              </a>
            ))}
            {p.websiteUrl && <a href={p.websiteUrl} target="_blank" rel="noopener noreferrer" className="mt-5 pt-4 border-t border-slate-100 inline-flex items-center gap-1 text-xs font-bold text-slate-700">Web partnera <ArrowUpRight className="w-3 h-3" /></a>}
          </article>
        ))}
      </div>

      <PartnerBanners />

      {articles.length > 0 && (
        <section className="max-w-3xl mx-auto">
          <h2 className="text-xl font-extrabold text-slate-900 mb-4">Články o sponzorech a partnerech</h2>
          <ul className="space-y-3">
            {articles.map(a => <li key={a.slug}><a className="font-semibold text-blue-700 hover:underline" href={`/clanky/${a.slug}`}>{a.title}</a>{a.summary && <p className="text-sm text-slate-600">{a.summary}</p>}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
};
