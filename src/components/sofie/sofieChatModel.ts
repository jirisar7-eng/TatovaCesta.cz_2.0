// Hybridní chat: okamžitá odpověď AI asistenta portálu přes registr modelů
// (sekundy, pravdivě označená, NENÍ to Sofie) a fronta pro Sofii (Muse),
// která odpovídá osobně v minutách. Složitější dotaz jde jedním tlačítkem
// předat Sofii; okno si její odpověď vyzvedává pollingem s poll tokenem.

export type ChatMode = 'instant' | 'sofie';
export type QueueStatus = 'QUEUED' | 'CLAIMED' | 'ANSWERED' | 'EXPIRED' | 'REJECTED';

export interface SofieMessage {
  id: string;
  sender: 'user' | 'sofie';
  text: string;
  timestamp: string;
  // SOFIE = odpověď napsala Sofie přes frontu; PORTAL = uvítání/stav z portálu.
  source?: 'SOFIE' | 'PORTAL' | 'AI_PORTAL';
  escalateQuery?: string;
  queueStatus?: QueueStatus | 'ERROR';
  questionId?: string;
  failedQuery?: string;
}

export interface SofieContext {
  userRole: string;
  isAuthenticated: boolean;
  userName: string;
  effectiveCapabilities: string[];
  currentRoute: string;
}

export interface PendingQuestion {
  id: string;
  pollToken: string;
  question: string;
}

export const nowTime = () =>
  new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });

// Pravdivý text o čekací době: Sofie odpovídá v minutách, ne okamžitě,
// a když právě neběží, dotaz ve frontě počká.
export const WAITING_TEXT =
  'Odpověď obvykle během minut až desítek minut, ne okamžitě. ' +
  'Když Sofie právě neběží, dotaz počká ve frontě a odpověď se tu objeví, jakmile ji napíše.';

export const PRIVACY_TEXT =
  'Nepište prosím citlivé osobní údaje — rodná čísla, adresy ani údaje o dětech. ' +
  'Dotaz i odpověď se po 7 dnech mažou.';

export const welcomeMessage = (isAuthenticated: boolean): SofieMessage => ({
  id: 'sofie-welcome',
  sender: 'sofie',
  text: (isAuthenticated ? 'Dobrý den. ' : 'Dobrý den, ve veřejném režimu odpovídáme na obecné otázky. ') + 'Okamžitou odpověď může dát AI asistent portálu (není to Sofie), pokud je právě dostupný. ' +
    'Složitější dotaz můžete jedním tlačítkem předat Sofii, která odpoví osobně. ' +
    (isAuthenticated ? 'Odpověď vám přijde sem i do soukromých zpráv v profilu. ' : '') +
    WAITING_TEXT,
  timestamp: nowTime(),
  source: 'PORTAL',
});

export const quickChoices = (ctx: SofieContext | null): string[] => {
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
  if (m.sender !== 'sofie') return null;
  if (m.source === 'SOFIE') return 'Odpověď Sofie — nejde o právní poradenství';
  if (m.source === 'AI_PORTAL') return 'Okamžitá odpověď AI asistenta portálu (není to Sofie) — ověřte si ji, nejde o právní poradenství';
  if (m.source === 'PORTAL') return 'Informace z portálu';
  return null;
};

export const senderLabel = (m: SofieMessage): string => {
  if (m.sender === 'user') return 'Vy';
  if (m.source === 'SOFIE') return 'Sofie';
  if (m.source === 'AI_PORTAL') return 'AI asistent portálu';
  if (m.queueStatus) return 'Stav dotazu';
  return 'Portál';
};

export const modeLabel = (ctx: SofieContext | null): string =>
  ctx?.isAuthenticated ? `Přihlášen: ${ctx.userName || ctx.userRole}` : 'Veřejný režim';

// Pravdivé stavy fronty pro návštěvníka.
export const queueStatusText = (status: QueueStatus | 'ERROR'): string => {
  switch (status) {
    case 'QUEUED': return `Dotaz čeká na Sofii. ${WAITING_TEXT}`;
    case 'CLAIMED': return 'Sofie dotaz právě zpracovává…';
    case 'ANSWERED': return 'Sofie odpověděla.';
    case 'EXPIRED': return 'Dotaz vypršel bez odpovědi. Zkuste to prosím znovu.';
    case 'REJECTED': return 'Na tento dotaz Sofie nemůže odpovědět. Osobní věci prosím řešte po přihlášení nebo přes kontakt.';
    case 'ERROR': return 'Stav dotazu se nepodařilo zjistit. Zkuste otázku prosím odeslat znovu.';
  }
};

export const isTerminalStatus = (status: QueueStatus | 'ERROR'): boolean =>
  status === 'ANSWERED' || status === 'EXPIRED' || status === 'REJECTED' || status === 'ERROR';

// Polling odpovědi: první kontrola brzy, pak každých 20 s; při chybách
// spojení se interval prodlužuje, ať server ani mobil zbytečně nezatěžujeme.
export const FIRST_POLL_DELAY_MS = 10_000;
export const POLL_INTERVAL_MS = 20_000;
export const pollDelayMs = (consecutiveFailures: number): number =>
  Math.min(POLL_INTERVAL_MS * 2 ** Math.max(0, consecutiveFailures), 120_000);

// Čekající dotazy přežijí zavření okna i obnovení stránky (sessionStorage,
// jen tato karta prohlížeče); poll token se nikam jinam neposílá.
export const PENDING_STORAGE_KEY = 'sofie-chat-pending-v1';

export const parsePending = (raw: string | null): PendingQuestion[] => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p): p is PendingQuestion =>
      Boolean(p) && typeof p.id === 'string' && typeof p.pollToken === 'string' &&
      typeof p.question === 'string').slice(0, 10);
  } catch {
    return [];
  }
};

// Přechodná nedostupnost serveru (restart při nasazení, proxy 502/503/504):
// zařazení dotazu se párkrát automaticky zopakuje, není to zamítnutí.
export const TRANSIENT_RETRY_DELAYS_MS = [1500, 3000, 6000];
export const isTransientStatus = (status: number): boolean =>
  status === 502 || status === 503 || status === 504;
export const transientFailureText =
  'Server je právě dočasně nedostupný, možná probíhá aktualizace portálu. ' +
  'Vaše otázka se nezařadila — zkuste ji prosím odeslat znovu za chvíli.';

// Složitější dotaz doporučíme předat Sofii: dlouhý text nebo osobní/spisová
// témata, kde okamžitá AI odpověď nestačí. Rozhodnutí je vždy na člověku.
export const isComplexQuestion = (q: string): boolean =>
  q.length > 600 ||
  /(můj případ|muj pripad|rozsudek|spis|podání|podani|odvolání|odvolani|předběžné|predbezne|znalec|posudek)/i.test(q);

export const INSTANT_UNAVAILABLE_TEXT =
  'Okamžitá odpověď teď není k dispozici. Dotaz můžete jedním tlačítkem předat Sofii, ' +
  'která odpoví osobně.';
