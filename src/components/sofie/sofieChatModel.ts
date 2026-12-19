import { OrionProposedAction } from '../../services/orion/orionTypes';

export interface SofieMessage {
  id: string;
  sender: 'user' | 'sofie';
  text: string;
  timestamp: string;
  decision?: 'ALLOW' | 'DENY' | 'AI_RECOMMENDATION' | 'HUMAN_APPROVAL_REQUIRED';
  source?: 'AI' | 'DETERMINISTIC';
  proposedActions?: OrionProposedAction[];
  correlationId?: string;
  failedQuery?: string;
}

export interface SofieContext {
  userRole: string;
  isAuthenticated: boolean;
  userName: string;
  effectiveCapabilities: string[];
  currentRoute: string;
}

export const nowTime = () =>
  new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });

export const welcomeMessage = (isAuthenticated: boolean): SofieMessage => ({
  id: 'sofie-welcome',
  sender: 'sofie',
  text: isAuthenticated
    ? 'Dobrý den, jsem Sofie. Pomůžu vám najít další krok na portálu.'
    : 'Dobrý den, jsem Sofie. Ve veřejném režimu odpovím na obecné otázky k portálu a opatrovnickým tématům. Osobní věci řešíme až po přihlášení.',
  timestamp: nowTime(),
  source: 'DETERMINISTIC',
});

export const quickChoices = (ctx: SofieContext | null): string[] => {
  if (ctx?.userRole === 'ADMIN' || ctx?.userRole === 'SUPER_ADMIN') {
    return [
      'Analyzuj stav auditních zjištění',
      'Zkontroluj bezpečnostní politiku AI',
      'Přehled aktivních kontrolních akcí',
      'Co umíš?',
    ];
  }
  if (ctx?.isAuthenticated) {
    return [
      'Jak postupovat při nečinnosti OSPOD?',
      'Převod zprávy podle zásad BIFF',
      'Jak funguje výpočet výživného?',
      'Kde najdu svůj spis?',
    ];
  }
  return [
    'Jak funguje kalkulačka výživného?',
    'Co je to BIFF komunikace?',
    'Kde najdu krizovou pomoc?',
    'Jak se připravit na OSPOD?',
  ];
};

export const sourceLabel = (m: SofieMessage): string | null => {
  if (m.sender !== 'sofie' || m.decision === 'DENY') return null;
  if (m.source === 'AI') return 'Odpověď AI — ověřte si ji, nejde o právní poradenství';
  if (m.source === 'DETERMINISTIC') return 'Informace z portálu';
  return null;
};

export const modeLabel = (ctx: SofieContext | null): string =>
  ctx?.isAuthenticated ? `Přihlášen: ${ctx.userName || ctx.userRole}` : 'Veřejný režim';

// Přechodná nedostupnost serveru (restart při nasazení, proxy 502/503/504):
// dotaz se zopakuje automaticky, není to zamítnutí ani chyba uživatele.
export const TRANSIENT_RETRY_DELAYS_MS = [1500, 3000, 6000];
export const isTransientStatus = (status: number): boolean =>
  status === 502 || status === 503 || status === 504;
export const transientFailureText =
  'Server je právě dočasně nedostupný, možná probíhá aktualizace portálu. ' +
  'Vaše otázka se neztratila — zkuste ji prosím odeslat znovu za chvíli.';
