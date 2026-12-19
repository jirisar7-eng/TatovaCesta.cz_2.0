import React from 'react';
import { CmsPageRenderer } from '../CmsPageRenderer';
import { VolunteerAgreementPage } from '../VolunteerAgreementPage';
import { VolunteerCodexPage } from '../VolunteerCodexPage';
import { GdprComplianceCenterPage } from '../GdprComplianceCenterPage';
import { FounderStoryPage } from '../FounderStoryPage';
import { SofieProfilePage } from '../SofieProfilePage';
import { ChangelogPage } from '../ChangelogPage';
import { AndroidAppPage } from '../AndroidAppPage';
import { LanguagesPage } from '../LanguagesPage';
import { PartnersView } from '../PartnersView';
import { AboutView } from '../AboutView';
import { ContactView } from '../ContactView';
import SupportUsPage from "../../../pages/SupportUsPage";
import { PsychologieView } from '../PsychologieView';
import { MajetekView } from '../MajetekView';
import { BiffCommunicationView } from '../BiffCommunicationView';
import { KalendarLhutView } from '../KalendarLhutView';
import type { PortalRouteContext } from './routeContext';

export function renderAboutComplianceRoutes(ctx: PortalRouteContext): React.ReactNode {
  const { slug, onNavigate } = ctx;

  // 3f. About Project Routes (/o-nas, /kontakt, /sponzori, /partneri)
  if (slug === 'majetek' || slug === 'financni-vyporadani') {
    return <MajetekView onNavigate={onNavigate} />;
  }
  if (slug === 'psychologie' || slug === 'psychologicka-podpora') {
    return <PsychologieView onNavigate={onNavigate} />;
  }
  if (slug === 'komunikace-biff' || slug === 'biff' || slug === 'deeskalace') {
    return <BiffCommunicationView onNavigate={onNavigate} />;
  }
  if (slug === 'kalendar' || slug === 'lhutnik' || slug === 'procesni-lhuty') {
    return <KalendarLhutView onNavigate={onNavigate} />;
  }

  if (slug === 'o-nas' || slug === 'o-projektu' || slug === 'about') {
    const isPuckEnabled =
      typeof window !== 'undefined' &&
      (localStorage.getItem('PUCK_O_NAS_RENDERER_ENABLED') === 'true' ||
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return <CmsPageRenderer slug="o-projektu" onNavigate={onNavigate} fallbackComponent={<AboutView onNavigate={onNavigate} />} />;
    }
    return <AboutView onNavigate={onNavigate} />;
  }
  if (slug === 'kontakt') {
    const fallbackComponent = <ContactView onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_KONTAKT_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <div className="space-y-8">
          <CmsPageRenderer slug="kontakt" onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
          <ContactView onNavigate={onNavigate} formOnly={true} />
        </div>
      );
    }
    return fallbackComponent;
  }
  if (slug === 'podporte-nas' || slug === 'podpora-a-spolek') {
    const fallbackComponent = <SupportUsPage />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_PODPORA_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <>
          <CmsPageRenderer slug="podpora" onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
          <SupportUsPage interactiveOnly={true} />
        </>
      );
    }
    return fallbackComponent;
  }

  if (slug === 'partneri' || slug === 'partners') {
    const isPuckEnabled =
      typeof window !== 'undefined' &&
      (localStorage.getItem('PUCK_PARTNERI_RENDERER_ENABLED') === 'true' ||
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');
    if (isPuckEnabled) {
      return <CmsPageRenderer slug="partneri" onNavigate={onNavigate} fallbackComponent={<PartnersView />} />;
    }
    return <PartnersView />;
  }

  if (slug === 'sponzori' || slug === 'sponsors') {
    const isPuckEnabled =
      typeof window !== 'undefined' &&
      (localStorage.getItem('PUCK_SPONZORI_RENDERER_ENABLED') === 'true' ||
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');
    if (isPuckEnabled) {
      return <CmsPageRenderer slug="sponzori" onNavigate={onNavigate} fallbackComponent={<PartnersView />} />;
    }
    return <PartnersView />;
  }

  // 3c. Volunteer Agreement Route (/dohoda-o-spolupraci, /e-dohoda, /volunteer-agreement, /e-dohoda-dobrovolnika)
  if (
    slug === 'dohoda-o-spolupraci' ||
    slug === 'e-dohoda' ||
    slug === 'volunteer-agreement' ||
    slug === 'dohoda-o-dobrovolne-spolupraci' ||
    slug === 'e-dohoda-dobrovolnika' ||
    slug === 'dohoda-dobrovolnika'
  ) {
    return <VolunteerAgreementPage onNavigate={onNavigate} />;
  }

  // 3d. Volunteer Codex Route (/kodex-dobrovolnika, /volunteer-code)
  if (slug === 'kodex-dobrovolnika' || slug === 'volunteer-code') {
    const isPuckEnabled =
      typeof window !== 'undefined' &&
      (localStorage.getItem('PUCK_KODEX_DOBROVOLNIKA_RENDERER_ENABLED') === 'true' ||
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');
    if (isPuckEnabled) {
      return <CmsPageRenderer slug="kodex-dobrovolnika" onNavigate={onNavigate} fallbackComponent={<VolunteerCodexPage onNavigate={onNavigate} />} />;
    }
    return <VolunteerCodexPage onNavigate={onNavigate} />;
  }

  // 3e. GDPR Compliance Center & Privacy Policy Route (/zasady-ochrany-osobnich-udaju, /privacy-policy, /gdpr, /gdpr-center)
  if (slug === 'zasady-ochrany-osobnich-udaju' || slug === 'privacy-policy' || slug === 'gdpr' || slug === 'gdpr-center') {
    const isPuckEnabled =
      typeof window !== 'undefined' &&
      (localStorage.getItem('PUCK_PRIVACY_POLICY_RENDERER_ENABLED') === 'true' ||
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');
    if (isPuckEnabled) {
      return <CmsPageRenderer slug="zasady-ochrany-osobnich-udaju" onNavigate={onNavigate} fallbackComponent={<GdprComplianceCenterPage onNavigate={onNavigate} />} />;
    }
    return <GdprComplianceCenterPage onNavigate={onNavigate} />;
  }

  // 3f. Founder Story Route (/moje-cesta-zakladatele)
  if (slug === 'cesta-zakladatele' || slug === 'moje-cesta-zakladatele') {
    const isPuckEnabled =
      typeof window !== 'undefined' &&
      (localStorage.getItem('PUCK_CESTA_ZAKLADATELE_RENDERER_ENABLED') === 'true' ||
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');
    if (isPuckEnabled) {
      return <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={<FounderStoryPage onNavigate={onNavigate} />} />;
    }
    return <FounderStoryPage onNavigate={onNavigate} />;
  }

  // Veřejný profil Sofie (/sofie, alias /profil-sofie) — viditelný každému
  // i bez přihlášení, záměrně mimo CMS, aby ho nešlo omylem odpublikovat.
  if (slug === 'sofie' || slug === 'profil-sofie') {
    return <SofieProfilePage onNavigate={onNavigate} />;
  }

  // Veřejný changelog všech funkcí (/changelog, aliasy /historie-verzi
  // a /co-je-noveho) — viditelný každému i bez přihlášení, záměrně mimo
  // CMS, aby ho nešlo omylem odpublikovat.
  if (slug === 'changelog' || slug === 'historie-verzi' || slug === 'co-je-noveho') {
    return <ChangelogPage onNavigate={onNavigate} />;
  }

  // Veřejné informace o Android aplikaci (/aplikace, aliasy /apk,
  // /android a /stahnout-aplikaci) — viditelné každému i bez přihlášení,
  // záměrně mimo CMS, aby údaje o APK nešlo omylem odpublikovat.
  if (
    slug === 'aplikace' ||
    slug === 'apk' ||
    slug === 'android' ||
    slug === 'stahnout-aplikaci'
  ) {
    return <AndroidAppPage onNavigate={onNavigate} />;
  }

  // Jazyky pro národnosti žijící v ČR (/jazyky, alias /languages) —
  // základní informace v jazycích největších komunit, záměrně mimo CMS.
  if (slug === 'jazyky' || slug === 'languages' || slug === 'jazyky-narodnosti') {
    return <LanguagesPage onNavigate={onNavigate} />;
  }

  return null;
}
