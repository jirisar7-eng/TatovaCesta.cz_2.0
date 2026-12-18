import React from 'react';
import type { PortalRouteContext } from './routeContext';
import { renderPrimaryRoutes } from './primaryRoutes';
import { renderCommunityAiRoutes } from './communityAiRoutes';
import { renderLegalAcademyRoutes } from './legalAcademyRoutes';
import { renderAboutComplianceRoutes } from './aboutComplianceRoutes';
import { renderContactLegalRoutes } from './contactLegalRoutes';

// Routovací tabulka slug -> komponenta v původním pořadí PublicPortal.tsx.
// První sekce, která slug obslouží (vrátí element místo null), vyhrává;
// poslední sekce vždy vrací výchozí CMS stránku.
export function renderPortalRoutes(ctx: PortalRouteContext): React.ReactNode {
  return (
    renderPrimaryRoutes(ctx) ??
    renderCommunityAiRoutes(ctx) ??
    renderLegalAcademyRoutes(ctx) ??
    renderAboutComplianceRoutes(ctx) ??
    renderContactLegalRoutes(ctx)
  );
}
