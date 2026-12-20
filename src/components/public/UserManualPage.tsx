import { apiFetch } from '../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import { SeoHead } from './SeoHead';
import { ShieldCheck, Book, Search, PlayCircle, FileText, LifeBuoy, ArrowRight } from 'lucide-react';
import { filterManualSections, type ManualSection } from '../../config/userManual';

type HelpSection = ManualSection;

interface UserManualPageProps { onNavigate?: (path: string) => void; }

export const UserManualPage: React.FC<UserManualPageProps> = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [helpData, setHelpData] = useState<HelpSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHelpData = async () => {
      try {
        const response = await apiFetch('/api/help');
        if (response.ok) {
          const data = await response.json();
          setHelpData(Array.isArray(data) ? data : []);
        } else {
          setLoadError('Manuál se nepodařilo načíst. Zkuste to prosím znovu později.');
        }
      } catch (error) {
        console.error('Failed to fetch help data', error);
        setLoadError('Manuál se nepodařilo načíst. Zkuste to prosím znovu později.');
      } finally {
        setLoading(false);
      }
    };
    fetchHelpData();
  }, []);

  const getIcon = (type: string) => {
    switch(type) {
      case 'play': return <PlayCircle className="w-6 h-6 text-blue-600" />;
      case 'file': return <FileText className="w-6 h-6 text-blue-600" />;
      case 'shield': return <ShieldCheck className="w-6 h-6 text-blue-600" />;
      case 'lifebuoy': return <LifeBuoy className="w-6 h-6 text-blue-600" />;
      default: return <Book className="w-6 h-6 text-blue-600" />;
    }
  };

  const filteredData = filterManualSections(helpData, searchQuery);

  return (
    <div className="min-h-screen bg-[var(--color-background,#f8fafc)] pb-20">
      <SeoHead
        title="Nápověda & Uživatelský manuál | Táta má právo"
        description="Kompletní průvodce systémem Táta má právo. Návody, postupy a odpovědi na vaše dotazy."
        canonicalPath="/user-manual"
      />
      <div className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-14 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-xs text-amber-400 font-bold uppercase tracking-wider mb-4">
            <Book className="w-4 h-4" />
            <span>Centrum nápovědy</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-6">
            Jak vám můžeme pomoci?
          </h1>
          
          <div className="max-w-2xl mx-auto relative mt-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Hledat v manuálu (např. 'banner', '2FA', 'soukromé zprávy', 'CoParent')..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-white/10 border border-white/20 rounded-2xl text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 backdrop-blur-sm transition-all text-sm sm:text-base"
            />
          </div>
        </div>
      </div>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="text-center py-20">
            <p className="text-slate-500 font-bold">Načítám manuál...</p>
          </div>
        ) : loadError ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-rose-200">
            <p className="text-rose-700 font-bold">{loadError}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-5 py-2.5 min-h-[44px] bg-blue-900 text-white font-bold text-xs rounded-xl hover:bg-blue-950 transition-colors"
            >
              Načíst znovu
            </button>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200">
            <p className="text-slate-500 font-bold">Pro hledaný výraz jsme v manuálu nic nenašli.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {filteredData.map(section => (
              <div key={section.id} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 bg-blue-50 rounded-2xl shrink-0">
                    {getIcon(section.iconType)}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">{section.title}</h2>
                    <p className="text-sm text-slate-500 mt-1">{section.description}</p>
                  </div>
                </div>
                
                <div className="mt-6 space-y-3">
                  {section.articles.length === 0 ? (
                    <p className="text-sm text-slate-400">Žádné články nenalezeny.</p>
                  ) : section.articles.map((article, idx) => (
                    <a
                      key={idx}
                      href={article.link}
                      {...(article.link.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      className="group flex items-center justify-between gap-3 p-3 min-h-[44px] rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        {article.type === 'video' ? (
                          <PlayCircle className="w-4 h-4 text-blue-600" />
                        ) : (
                          <FileText className="w-4 h-4 text-slate-400" />
                        )}
                        <span>
                          <span className="block text-sm font-semibold text-slate-700 group-hover:text-blue-700">{article.title}</span>
                          {article.summary ? (
                            <span className="block text-sm text-slate-500 mt-0.5">{article.summary}</span>
                          ) : null}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 transition-colors" />
                    </a>
                  ))}
                </div>
                
                {searchQuery && (
                  <div className="mt-6 pt-6 border-t border-slate-100">
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      Zobrazit všechny články v této sekci
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        
        <div className="mt-12 bg-slate-900 rounded-3xl p-8 sm:p-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-blue-600/10 blur-3xl rounded-full translate-x-1/3 -translate-y-1/2"></div>
          <div className="relative z-10">
            <LifeBuoy className="w-12 h-12 text-blue-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-white mb-2">Nenašli jste, co jste hledali?</h3>
            <p className="text-slate-300 mb-6 max-w-lg mx-auto">
              Můžete otevřít tiket podpory. Odpověď ani lhůtu odpovědi nemůžeme zaručit; v akutním ohrožení volejte 112.
            </p>
            <a href="/podpora" className="inline-flex items-center min-h-[44px] px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl transition-colors">
              Kontaktovat podporu
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
