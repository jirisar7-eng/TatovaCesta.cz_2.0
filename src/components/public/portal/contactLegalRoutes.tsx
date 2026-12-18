import React from 'react';
import { CmsPageRenderer } from '../CmsPageRenderer';
import { UserManualPage } from '../UserManualPage';
import { SitemapPage } from '../SitemapPage';
import { ZivotniSituacePage } from '../HubInfoPages';
import { EcosystemProjectsPage } from '../EcosystemProjectsPage';
import { LegalDocsPage } from '../../../pages/LegalDocsPage';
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
  const { slug, onNavigate } = ctx;

  // 4. Contact Route (/kontakt) — obsah včetně funkčního formuláře dodává CMS stránka;
  // žádný duplicitní formulář s falešným odesláním se zde nerenderuje.
  if (slug === 'kontakt') {
    return <CmsPageRenderer slug="kontakt" onNavigate={onNavigate} />;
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
