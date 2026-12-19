import React, { useEffect } from 'react';
import { analytics } from '../../lib/analyticsClient';
import { useText } from '../../context/TextContext';
import { renderPortalRoutes } from './portal/routes';


interface PublicPortalProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  currentUser?: { id: string; email?: string; name?: string } | null;
  onOpenCookieSettings?: () => void;
}

export const PublicPortal: React.FC<PublicPortalProps> = ({ currentPath, onNavigate, currentUser, onOpenCookieSettings }) => {
  const { t } = useText();
  // Extract slug from path (e.g. "/o-projektu" -> "o-projektu")
  const rawPath = currentPath.split('?')[0].split('#')[0];
  const cleanPath = rawPath === '' || rawPath === '/' ? '/' : rawPath;
  const slug = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;

  // Real, privacy-safe analytics page tracking (Zero PII)
  useEffect(() => {
    analytics.trackPageView(cleanPath, { isAuth: !!currentUser });
  }, [cleanPath, currentUser]);

  return renderPortalRoutes({
    slug,
    cleanPath,
    currentPath,
    onNavigate,
    onOpenCookieSettings,
  });
};
