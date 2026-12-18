import React from 'react';
import { CmsPageRenderer } from '../CmsPageRenderer';
import { StudyLibraryPage } from '../StudyLibraryPage';
import { StateLawsView } from '../StateLawsView';
import { StateStatisticsView } from '../StateStatisticsView';
import { NewsHubView } from '../news/NewsHubView';
import { RegistrSubjektu } from '../RegistrSubjektu';
import { MapaSubjektuView } from '../MapaSubjektuView';
import {
  OspodGuideView,
  CaseFileGuideView,
  CourtGuideView,
  EnforcementGuideView,
  ExpertReportsGuideView,
  AppealsGuideView,
  InternationalDisputesGuideView,
  HealthcareGuideView,
  SchoolsGuideView,
  LegalGuideDynamicView,
  AgendaView,
  RightsView,
  CaseLawView,
  DocumentsView
} from '../legal';
import {
  StudiesView,
  VideothequeView,
  QuizzesView,
  WikiView
} from '../academy';
import { SeoHead } from '../SeoHead';
import type { PortalRouteContext } from './routeContext';

export function renderLegalAcademyRoutes(ctx: PortalRouteContext): React.ReactNode {
  const { slug, currentPath, onNavigate } = ctx;

  // 3a2. Opatrovnictví & Právo Routes (/agenda, /prava, /judikatura, /dokumenty, /registr-subjektu, /mapa-subjektu)
  if (slug === 'registr-subjektu' || slug === 'subjekty' || slug === 'hodnoceni-subjektu' || slug === 'hodnoceni') {
    return <RegistrSubjektu onNavigate={onNavigate} />;
  }
  if (slug === 'mapa-subjektu' || slug === 'mapa' || slug === 'subjekty-mapa' || slug === 'map') {
    return <MapaSubjektuView currentPath={currentPath} onNavigate={onNavigate} />;
  }
  // 3a. Legal Guides & Dynamic Guide Routes
  if (slug.startsWith('pruvodce/') || slug.startsWith('pruvodci/')) {
    const guideSlug = slug.replace(/^pruvodce\//, '').replace(/^pruvodci\//, '');
    return <LegalGuideDynamicView slug={guideSlug} onNavigate={onNavigate} />;
  }
  if (slug === 'ospod' || slug === 'socialni-setreni') {
    return <LegalGuideDynamicView slug="ospod" fallbackComponent={<OspodGuideView onNavigate={onNavigate} />} onNavigate={onNavigate} />;
  }
  if (slug === 'spis' || slug === 'nahlizeni-do-spisu' || slug === 'case-file') {
    return <LegalGuideDynamicView slug="spis" fallbackComponent={<CaseFileGuideView onNavigate={onNavigate} />} onNavigate={onNavigate} />;
  }
  if (slug === 'soud' || slug === 'soudni-rizeni' || slug === 'soudni-pruvodce' || slug === 'court') {
    return <LegalGuideDynamicView slug="soud" fallbackComponent={<CourtGuideView onNavigate={onNavigate} />} onNavigate={onNavigate} />;
  }

  if (slug === 'vykon-rozhodnuti' || slug === 'mareni-styku') {
    return <LegalGuideDynamicView slug="vykon-rozhodnuti" fallbackComponent={<EnforcementGuideView onNavigate={onNavigate} />} onNavigate={onNavigate} />;
  }

  if (slug === 'znalecke-posudky' || slug === 'znalci') {
    return <LegalGuideDynamicView slug="znalecke-posudky" fallbackComponent={<ExpertReportsGuideView onNavigate={onNavigate} />} onNavigate={onNavigate} />;
  }

  if (slug === 'odvolani' || slug === 'opravne-prostredky' || slug === 'dovolani' || slug === 'ustavni-stiznost') {
    return <LegalGuideDynamicView slug="odvolani" fallbackComponent={<AppealsGuideView onNavigate={onNavigate} />} onNavigate={onNavigate} />;
  }

  if (slug === 'mezinarodni-spory' || slug === 'umpod' || slug === 'unos-ditete') {
    return <LegalGuideDynamicView slug="mezinarodni-spory" fallbackComponent={<InternationalDisputesGuideView onNavigate={onNavigate} />} onNavigate={onNavigate} />;
  }

  if (slug === 'zdravotni-pece' || slug.startsWith('zdravotni-pece/') || slug === 'zdravotni-dokumentace' || slug === 'ocr') {
    let subPath = '';
    if (slug.startsWith('zdravotni-pece/')) {
      subPath = slug.replace(/^zdravotni-pece\//, '');
    } else if (slug === 'zdravotni-dokumentace') {
      subPath = 'dokumentace';
    } else if (slug === 'ocr') {
      subPath = 'ocr';
    }
    return <LegalGuideDynamicView slug="zdravotni-pece" subPath={subPath} fallbackComponent={<HealthcareGuideView subPath={subPath} onNavigate={onNavigate} />} onNavigate={onNavigate} />;
  }

  if (slug === 'skola' || slug === 'skolka' || slug === 'skolni-informace' || slug === 'zmena-skoly') {
    return <LegalGuideDynamicView slug="skola" fallbackComponent={<SchoolsGuideView onNavigate={onNavigate} />} onNavigate={onNavigate} />;
  }

  if (slug === 'agenda' || slug === 'opatrovnicka-agenda') {
    return <AgendaView onNavigate={onNavigate} />;
  }
  if (slug === 'prava' || slug === 'rights') {
    return <RightsView onNavigate={onNavigate} />;
  }
  if (slug === 'judikatura' || slug === 'pripadova-databaze' || slug === 'rozsudky' || slug === 'pripady') {
    return <CaseLawView onNavigate={onNavigate} />;
  }
  if (slug === 'dokumenty' || slug === 'ke-stazeni' || slug === 'vzory') {
    return <DocumentsView onNavigate={onNavigate} />;
  }

  if (slug === "novinky" || slug === "aktuality" || slug === "news") {
    return <NewsHubView />;
  }

  // 3a3. Akademie Routes (/studia, /videoteka, /kvizy, /wiki)
  if (slug === 'studia' || slug === 'knihovna-studii' || slug === 'kurzy') {
    const fallbackComponent = <StudiesView onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_KNIHOVNA_STUDII_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }
  if (slug === 'videoteka' || slug === 'videa' || slug === 'webinare') {
    const fallbackComponent = <VideothequeView onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_VIDEOTEKA_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }
  if (slug === 'kvizy' || slug === 'vzdelavani' || slug === 'trenazer') {
    const fallbackComponent = <QuizzesView onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_VZDELAVANI_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }
  if (slug === 'wiki' || slug === 'legal-wiki' || slug === 'slovnik' || slug === 'pojmy') {
    const fallbackComponent = <WikiView onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_LEGAL_WIKI_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }

  // 3b. Scientific Studies Route (/studie)
  if (slug === 'studie' || slug.startsWith('studie/')) {
    const studySlug = slug.startsWith('studie/') ? slug.replace(/^studie\//, '') : undefined;
    const fallbackComponent = (
      <div className="space-y-4 pt-2">
        <SeoHead
          title="Vědecké studie • Táta má právo"
          description="Knihovna recenzovaných vědeckých studií o přespávání kojenců, střídavé péči a citové vazbě pro opatrovnické soudy a OSPOD."
          canonicalPath="/studie"
        />
        <StudyLibraryPage initialSlug={studySlug} />
      </div>
    );

    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_STUDIE_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }

  // 3c. State Data Routes: e-Sbírka / Laws (/state-laws, /e-sbirka, /zakony)
  if (slug === 'state-laws' || slug === 'e-sbirka' || slug === 'zakony' || slug === 'e-legislativa') {
    return <StateLawsView onNavigate={onNavigate} />;
  }

  // 3d. State Data Routes: Statistics (/state-statistics, /statistiky, /statistika)
  if (slug === 'state-statistics' || slug === 'statistiky' || slug === 'statistika') {
    return <StateStatisticsView />;
  }


  return null;
}
