import React from 'react';
import { VolunteersPage } from '../VolunteersPage';
import { Hero } from '../Hero';
import { CorePrincipleCard } from '../CorePrincipleCard';
import { ArticlesSection } from '../ArticlesSection';
import { FaqSection } from '../FaqSection';
import { ModulesSection } from '../ModulesSection';
import { CmsPageRenderer } from '../CmsPageRenderer';
import { ArticleDetailView } from '../ArticleDetailView';
import { SharedAuditView } from '../SharedAuditView';
import { LegalHubPage } from '../../../pages/LegalHubPage';
import { MyCasePage } from '../../../pages/MyCasePage';
import { CoParentHubPage } from '../../../pages/CoParentHubPage';
import { AiContextView } from '../AiContextView';
import { LegalGuideDynamicView } from '../legal';
import { SeoHead } from '../SeoHead';
import { PortalActivityPanel } from '../PortalActivityPanel';
import { CareHubPublicLandingView } from '../CareHubPublicLandingView';
import type { PortalRouteContext } from './routeContext';

export function renderPrimaryRoutes(ctx: PortalRouteContext): React.ReactNode {
  const { slug, cleanPath, onNavigate, onOpenCookieSettings } = ctx;

  if (cleanPath.startsWith('/audit/share/') || cleanPath.startsWith('/audity/share/')) {
    const shareToken = cleanPath.split('/share/')[1] || '';
    return <SharedAuditView token={shareToken} onNavigate={onNavigate} />;
  }

  // 0.0 Public Activity / Statistika Portálu (/aktivita-portalu, /aktivita, /statistiky-portalu)
  if (slug === 'aktivita-portalu' || slug === 'aktivita' || slug === 'statistiky-portalu') {
    return (
      <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 space-y-6">
        <SeoHead
          title="Aktivita na portálu • Táta má právo"
          description="Živý přehled využití komunitních a právních nástrojů na portálu Táta má právo."
          canonicalPath="/aktivita-portalu"
        />
        <PortalActivityPanel variant="full" onNavigate={onNavigate} />
      </div>
    );
  }


  // 0. Volunteers Route (/dobrovolnici, /o-projektu/dobrovolnici)
  if (slug === 'dobrovolnici' || slug === 'dobrovolnictvi' || slug === 'hledame-kolegy' || slug === 'o-projektu/dobrovolnici') {
    const fallbackComponent = <VolunteersPage onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_DOBROVOLNICI_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <>
          <CmsPageRenderer slug="dobrovolnici" onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
          <VolunteersPage onNavigate={onNavigate} formOnly={true} />
        </>
      );
    }
    return fallbackComponent;
  }

  // 0.1 My Case / Osobní spis otce (/muj-pripad)
  if (slug === 'muj-pripad' || slug === 'pripad' || slug === 'moje-slozka') {
    return (
      <div className="space-y-4 pt-2">
        <SeoHead
          title="Můj případ • Osobní klientská složka otce"
          description="Komplexní digitální spis otce pro správu dětí, termínů, soudních řízení, zpráv OSPOD a důkazních materiálů."
          canonicalPath="/muj-pripad"
        />
        <MyCasePage onNavigate={onNavigate} />
      </div>
    );
  }

  // 0.3 AI Context & Machine Index (/ai-context)
  if (slug === 'ai-context') {
    return <AiContextView onNavigate={onNavigate} />;
  }

  // 0.1B Care Hub / Péče o dítě
  if (slug === 'pece' || slug === 'moje-dite') {
    return <CareHubPublicLandingView onNavigate={onNavigate} />;
  }
  // 0.2 CoParent Hub (/coparent-hub, /coparent)
  if (slug === 'coparent-hub' || slug === 'coparent' || slug === 'spolurodicovsky-hub') {
    return <CoParentHubPage onNavigate={onNavigate} />;
  }

  // 1. Homepage Route
  if (cleanPath === '/' || slug === 'home' || slug === 'domu' || slug === 'verejny-portal') {
    const fallbackComponent = (
      <div className="space-y-4">
        <SeoHead
          title="Táta má právo • Pro nejlepší zájem dítěte"
          description="Komplexní opora pro otce v opatrovnických situacích. Právní orientace, psychologická podpora a spravedlivá péče zohledňující NEJLEPŠÍ ZÁJEM DÍTĚTE."
          canonicalPath="/"
        />
        <Hero onNavigate={onNavigate} />
        <PortalActivityPanel variant="compact" onNavigate={onNavigate} className="my-2" />
        <CorePrincipleCard />
        <ArticlesSection onNavigate={onNavigate} />
        <ModulesSection onNavigate={onNavigate} />
        <FaqSection />
      </div>
    );

    return <CmsPageRenderer slug="home" onNavigate={onNavigate} fallbackComponent={fallbackComponent} />;
  }

  // 2. Classic Articles Route (/clanky, /clanky/:slug)
  if (slug === 'clanky' || slug.startsWith('clanky/')) {
    if (slug.startsWith('clanky/')) {
      const articleSlug = slug.replace(/^clanky\//, '');
      return <ArticleDetailView slug={articleSlug} onNavigate={onNavigate} />;
    }
    
    const fallbackComponent = (
      <div className="space-y-4 pt-4">
        <SeoHead
          title="Články & Rady pro rodiče"
          description="Praktické články, rady a doporučení pro otce a rodiče v každodenních i náročných rodinných situacích."
          canonicalPath="/clanky"
        />
        <ArticlesSection onNavigate={onNavigate} />
      </div>
    );

    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_CLANKY_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return <CmsPageRenderer slug="clanky" onNavigate={onNavigate} fallbackComponent={fallbackComponent} />;
    }
    return fallbackComponent;
  }

  // 2b. Legal Methodology & Case Law Route (/metodika, /metodika/:slug)
  if (slug === 'metodika' || slug.startsWith('metodika/')) {
    if (slug.startsWith('metodika/')) {
      const guideSlug = slug.replace(/^metodika\//, '');
      return (
        <LegalGuideDynamicView 
          slug={guideSlug} 
          fallbackComponent={<ArticleDetailView slug={guideSlug} onNavigate={onNavigate} />} 
          onNavigate={onNavigate} 
        />
      );
    }
    return (
      <div className="space-y-4 pt-4">
        <SeoHead
          title="Metodické články & Judikatura"
          description="Odborná metodika opatrovnického práva, procesní průvodci a přelomová judikatura Ústavního a Nejvyššího soudu."
          canonicalPath="/metodika"
        />
        <LegalHubPage onNavigate={onNavigate} onOpenCookieSettings={onOpenCookieSettings || (() => {})} />
      </div>
    );
  }

  // 3. FAQ Route (/faq)
  if (slug === 'faq') {
    const fallbackComponent = (
      <div className="space-y-4 pt-4">
        <SeoHead
          title="Časté dotazy (FAQ)"
          description="Odpovědi na nejčastější otázky otců ohledně střídavé péče, výživného, OSPOD a opatrovnických soudů."
          canonicalPath="/faq"
        />
        <FaqSection />
      </div>
    );

    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_FAQ_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return <CmsPageRenderer slug="faq" onNavigate={onNavigate} fallbackComponent={fallbackComponent} />;
    }
    return fallbackComponent;
  }


  return null;
}
