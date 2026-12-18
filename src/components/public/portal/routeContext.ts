export interface PortalRouteContext {
  slug: string;
  cleanPath: string;
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenCookieSettings?: () => void;
}
