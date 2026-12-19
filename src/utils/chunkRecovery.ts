// Obnova po nasazení nové verze: prohlížeč může mít v cache starý
// index/chunk (hashovaný soubor už na serveru není) a dynamický import
// pak spadne hláškou „Failed to fetch dynamically imported module".
// Jednou automaticky vyčistíme cache aplikace a načteme čerstvý index;
// pojistka v sessionStorage brání smyčce, ruční tlačítko ji obchází.
export const CHUNK_RECOVERY_KEY = 'tata-ma-pravo:chunk-recovery-at';
export const CHUNK_RECOVERY_WINDOW_MS = 2 * 60 * 1000;

const PATTERNS = [
  /failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /importing a module script failed/i,
  /chunkloaderror/i,
  /loading chunk [\w-]+ failed/i,
  /\/assets\/[\w.-]+\.(?:js|css)/i,
];

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? '');
  return PATTERNS.some((p) => p.test(message));
}

export function shouldAutoRecover(lastAttemptAt: number | null, now: number): boolean {
  return !lastAttemptAt || now - lastAttemptAt > CHUNK_RECOVERY_WINDOW_MS;
}

let recovering = false;

export async function recoverFromStaleChunk(force = false): Promise<boolean> {
  if (recovering || typeof window === 'undefined') return false;
  const now = Date.now();
  let last: number | null = null;
  try {
    last = Number(window.sessionStorage.getItem(CHUNK_RECOVERY_KEY)) || null;
  } catch { /* soukromý režim */ }
  if (!force && !shouldAutoRecover(last, now)) return false;
  recovering = true;
  try {
    window.sessionStorage.setItem(CHUNK_RECOVERY_KEY, String(now));
  } catch { /* pokračujeme i bez pojistky */ }
  try {
    if ('caches' in window) {
      const names = await window.caches.keys();
      await Promise.all(
        names.filter((n) => n.startsWith('tata-ma-pravo-')).map((n) => window.caches.delete(n)),
      );
    }
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      await registration?.update().catch(() => undefined);
    }
  } catch { /* cache se nepodařilo vyčistit, reload i tak pomůže */ }
  const url = new URL(window.location.href);
  url.searchParams.set('_v', String(now));
  window.location.replace(url.toString());
  return true;
}

// Po úspěšné obnově uklidíme cache-bust parametr z adresy.
export function cleanupRecoveryParam(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (url.searchParams.has('_v')) {
    url.searchParams.delete('_v');
    window.history.replaceState(null, '', url.toString());
  }
}

export function installChunkRecoveryHandlers(): void {
  if (typeof window === 'undefined') return;
  cleanupRecoveryParam();
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    void recoverFromStaleChunk();
  });
  window.addEventListener('unhandledrejection', (event) => {
    if (isChunkLoadError(event.reason)) void recoverFromStaleChunk();
  });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type === 'CHUNK_MISSING') void recoverFromStaleChunk();
    });
  }
}
