import React from 'react';
import { CmsPageRenderer } from '../CmsPageRenderer';
import { AlimonyCalculatorPage } from '../../../pages/AlimonyCalculatorPage';
import {
  CrisisCommunityPortal,
  SosPlanView,
  SosPlan48HoursView,
  ForumView,
  CaseStoriesView,
  MementoView,
  LegalHelpView,
  SupportView
} from '../community';
import {
  AiAssistantView,
  AiGuideView,
  AiCaseManagerView,
  AiSimulatorView,
  AiFormsView
} from '../ai';
import type { PortalRouteContext } from './routeContext';

export function renderCommunityAiRoutes(ctx: PortalRouteContext): React.ReactNode {
  const { slug, cleanPath, onNavigate } = ctx;

  // 3a. Krizová pomoc & Komunita Routes
  if (slug === 'krizova-pomoc') {
    const fallbackComponent = <CrisisCommunityPortal onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_KRIZOVA_POMOC_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }
  if (slug === 'sos-plan' || slug === 'crisis') {
    const fallbackComponent = <SosPlanView onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_SOS_PLAN_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }
  if (slug === 'sos-plan/48-hodin' || slug === 'sos-plan-48') {
    return <SosPlan48HoursView onNavigate={onNavigate} />;
  }
  if (slug === 'forum') {
    const fallbackComponent = <ForumView onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_FORUM_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }
  if (slug === 'pribehy' || slug === 'stories') {
    const fallbackComponent = <CaseStoriesView onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_PRIBEHY_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }
  if (slug === 'memento' || slug.startsWith('memento/')) {
    const fallbackComponent = <MementoView onNavigate={onNavigate} currentPath={cleanPath} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_MEMENTO_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled && slug === 'memento') {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }
  if (slug === 'pravni-poradna' || slug === 'advice') {
    const fallbackComponent = <LegalHelpView onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_PRAVNI_PORADNA_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }
  if (slug === 'podpora' || slug === 'support') {
    const fallbackComponent = <SupportView onNavigate={onNavigate} />;
    const isPuckEnabled = typeof window !== 'undefined' && 
      (localStorage.getItem('PUCK_PODPORA_KOMUNITA_RENDERER_ENABLED') === 'true' || 
       localStorage.getItem('PUCK_PUBLIC_RENDERER_ENABLED') === 'true');

    if (isPuckEnabled) {
      return (
        <CmsPageRenderer slug={slug} onNavigate={onNavigate} fallbackComponent={fallbackComponent} />
      );
    }
    return fallbackComponent;
  }

  // 3a1. AI Nástroje Routes
  if (slug === 'ai-asistent' || slug === 'ai-assistant') {
    return <AiAssistantView onNavigate={onNavigate} />;
  }
  if (slug === 'ai-pruvodce' || slug === 'ai-guide' || slug === 'pruvodce') {
    return <AiGuideView onNavigate={onNavigate} />;
  }
  if (slug === 'ai-case-manager' || slug === 'case-manager' || slug === 'rozbor-spisu') {
    return <AiCaseManagerView onNavigate={onNavigate} />;
  }
  if (slug === 'ai-simulator' || slug === 'simulator' || slug === 'plan-pece' || slug === 'simulator-predavani') {
    return <AiSimulatorView onNavigate={onNavigate} />;
  }
  if (slug === 'ai-formulare' || slug === 'centrum-formularu' || slug === 'formulare') {
    return <AiFormsView onNavigate={onNavigate} />;
  }
  if (slug === 'kalkulacka-vyzivneho' || slug === 'vyzivne') {
    return <AlimonyCalculatorPage onNavigate={onNavigate} />;
  }


  return null;
}
