import React, { useState, useEffect } from 'react';
import { PublicComplianceView } from './PublicComplianceView';
import { CaseDatabaseView } from './CaseDatabaseView';
import { SponsorsView } from './SponsorsView';
import { ExperimentalLabPage } from '../experimental/ExperimentalLabPage';
import { ExperimentDetailView } from '../experimental/views/ExperimentDetailView';
import { KalendarView } from '../placeholderViews';
import { analytics } from '../../lib/analyticsClient';
import { useText } from '../../context/TextContext';
import { MessageSquare } from 'lucide-react';
import { renderPortalRoutes } from './portal/routes';

// Nepoužité importy výše (PublicComplianceView, CaseDatabaseView, SponsorsView,
// ExperimentalLabPage, ExperimentDetailView, KalendarView, MessageSquare) jsou
// zachované z původního PublicPortal.tsx, aby se neměnilo načítání modulů.

interface PublicPortalProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  currentUser?: { id: string; email?: string; name?: string } | null;
  onOpenCookieSettings?: () => void;
}

export const PublicPortal: React.FC<PublicPortalProps> = ({ currentPath, onNavigate, currentUser, onOpenCookieSettings }) => {
  const { t } = useText();
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactMessage, setContactMessage] = useState({ name: '', email: '', phone: '', subject: '', text: '' });

  // Extract slug from path (e.g. "/o-projektu" -> "o-projektu")
  const rawPath = currentPath.split('?')[0].split('#')[0];
  const cleanPath = rawPath === '' || rawPath === '/' ? '/' : rawPath;
  const slug = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;

  // Real, privacy-safe analytics page tracking (Zero PII)
  useEffect(() => {
    analytics.trackPageView(cleanPath, { isAuth: !!currentUser });
  }, [cleanPath, currentUser]);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSubmitted(true);
    setTimeout(() => {
      setContactSubmitted(false);
      setContactMessage({ name: '', email: '', phone: '', subject: '', text: '' });
    }, 5000);
  };

  return renderPortalRoutes({
    slug,
    cleanPath,
    currentPath,
    onNavigate,
    onOpenCookieSettings,
    contactSubmitted,
    contactMessage,
    setContactMessage,
    handleContactSubmit,
  });
};
