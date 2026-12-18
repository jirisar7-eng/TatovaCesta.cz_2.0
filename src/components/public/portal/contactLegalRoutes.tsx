import React from 'react';
import { CmsPageRenderer } from '../CmsPageRenderer';
import { UserManualPage } from '../UserManualPage';
import { SitemapPage } from '../SitemapPage';
import { ZivotniSituacePage } from '../HubInfoPages';
import { EcosystemProjectsPage } from '../EcosystemProjectsPage';
import { LegalDocsPage } from '../../../pages/LegalDocsPage';
import { Send, CheckCircle2, Phone, Mail, MapPin } from 'lucide-react';
import type { PortalRouteContext } from './routeContext';

const COMPLIANCE_SLUGS = [
  'podminky-uzivani',
  'gdpr',
  'cookies',
  'moje-pravni-dokumenty',
  'dobrovolnicky-kodex',
  'ai-prohlaseni',
  'terms',
  'privacy',
  'legal',
  'volunteer_code',
  'ai_statement',
];

export function renderContactLegalRoutes(ctx: PortalRouteContext): React.ReactNode {
  const { slug, onNavigate, contactSubmitted, contactMessage, setContactMessage, handleContactSubmit } = ctx;

  // 4. Contact Route (/kontakt) with Interactive Form & CMS Renderer
  if (slug === 'kontakt') {
    return (
      <div className="space-y-8">
        <CmsPageRenderer slug="kontakt" onNavigate={onNavigate} />

        {/* Contact Interactive Form Section */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block mb-1">
                Napište nám
              </span>
              <h3 className="text-2xl font-black text-slate-900 mb-4">
                Kontaktní formulář poradny
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-6">
                Máte dotaz k opatrovnickému řízení, jednání s OSPOD nebo potřebujete nasměrovat? Napište nám a náš tým se vám ozve zpět.
              </p>

              <div className="space-y-4 text-xs">
                <div className="flex items-center gap-3 text-slate-700">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 font-bold">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">E-mail</span>
                    <strong className="text-slate-900">info@tatovacesta.cz</strong>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-slate-700">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 font-bold">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Krizová pomoc</span>
                    <strong className="text-slate-900">112 / 158 / 155</strong>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-slate-700">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 font-bold">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Provozovatel projektu</span>
                    <strong className="text-slate-900">Praha, Česká republika</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
              {contactSubmitted ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-lg font-bold text-slate-900">Zpráva byla úspěšně odeslána</h4>
                  <p className="text-xs text-slate-600">
                    Děkujeme za váš dotaz. Naši poradci váš požadavak zpracují a ozvou se vám na zadaný e-mail.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Jméno a příjmení
                    </label>
                    <input
                      type="text"
                      required
                      value={contactMessage.name}
                      onChange={(e) => setContactMessage({ ...contactMessage, name: e.target.value })}
                      placeholder="Jan Svoboda"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        E-mail
                      </label>
                      <input
                        type="email"
                        required
                        value={contactMessage.email}
                        onChange={(e) => setContactMessage({ ...contactMessage, email: e.target.value })}
                        placeholder="jan@example.com"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Telefon (volitelné)
                      </label>
                      <input
                        type="tel"
                        value={contactMessage.phone}
                        onChange={(e) => setContactMessage({ ...contactMessage, phone: e.target.value })}
                        placeholder="+420 777 ..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Předmět dotazu
                    </label>
                    <input
                      type="text"
                      required
                      value={contactMessage.subject}
                      onChange={(e) => setContactMessage({ ...contactMessage, subject: e.target.value })}
                      placeholder="Např. Příprava na jednání OSPOD"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Text dotazu
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={contactMessage.text}
                      onChange={(e) => setContactMessage({ ...contactMessage, text: e.target.value })}
                      placeholder="Popište stručně svou situaci..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-blue-900 text-white font-bold rounded-xl text-xs hover:bg-blue-950 transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Odeslat zprávu do poradny</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4b. Central Legal Hub & Compliance Documents Route (/pravni-dokumenty, /smlouva-dobrovolnik, and all individual compliance slugs)
  if (slug === 'pravni-dokumenty' || slug === 'smlouva-dobrovolnik' || COMPLIANCE_SLUGS.includes(slug)) {
    const initialKey = slug === 'smlouva-dobrovolnik' ? 'dohoda-o-spolupraci' : (slug === 'pravni-dokumenty' ? undefined : slug);
    return <LegalDocsPage onNavigate={onNavigate} initialDocKey={initialKey} />;
  }

  // 5. User Manual Route (/user-manual)
  if (slug === 'user-manual') {
    const isPuckEnabled =
      typeof window !== 'undefined' &&
      (localStorage.getItem('PUCK_USER_MANUAL_RENDERER_ENABLED') === 'true' ||
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return <CmsPageRenderer slug="user-manual" onNavigate={onNavigate} fallbackComponent={<UserManualPage onNavigate={onNavigate} />} />;
    }
    return <UserManualPage onNavigate={onNavigate} />;
  }

  // 6. Sitemap Route (/sitemap)
  if (slug === 'sitemap') {
    const isPuckEnabled =
      typeof window !== 'undefined' &&
      (localStorage.getItem('PUCK_SITEMAP_RENDERER_ENABLED') === 'true' ||
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return <CmsPageRenderer slug="sitemap" onNavigate={onNavigate} fallbackComponent={<SitemapPage onNavigate={onNavigate} />} />;
    }
    return <SitemapPage onNavigate={onNavigate} />;
  }

  if (slug === 'zivotni-situace') {
    return <ZivotniSituacePage onNavigate={onNavigate} />;
  }
  if (slug === 'projekty' || slug === 'synthesis-hub') {
    return <EcosystemProjectsPage onNavigate={onNavigate} />;
  }

  // 7. Default CMS Page Router for all other slugs (/o-projektu, /zivotni-situace, /dobrovolnictvi, etc.)
  return <CmsPageRenderer slug={slug} onNavigate={onNavigate} />;
}
