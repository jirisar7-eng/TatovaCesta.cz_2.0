import type { Dispatch, FormEvent, SetStateAction } from 'react';

export interface PortalContactMessage {
  name: string;
  email: string;
  phone: string;
  subject: string;
  text: string;
}

export interface PortalRouteContext {
  slug: string;
  cleanPath: string;
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenCookieSettings?: () => void;
  contactSubmitted: boolean;
  contactMessage: PortalContactMessage;
  setContactMessage: Dispatch<SetStateAction<PortalContactMessage>>;
  handleContactSubmit: (e: FormEvent) => void;
}
