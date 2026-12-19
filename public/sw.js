// Táta má právo — offline režim (web, PWA i Android WebView obal).
// Zásady:
//  - App shell + hashované JS/CSS se precachují při instalaci, takže
//    portál nastartuje i bez sítě už po první návštěvě.
//  - Veřejný obsah (články, stránky CMS, partneři, FAQ) jede
//    stale-while-revalidate: offline se ukáže poslední uložená verze.
//  - Osobní a citlivé cesty se NIKDY necachují a nikdy se nevrací
//    z cache. API offline vrací pravdivé JSON 503, ne HTML stránku.
const CACHE_VERSION = 'v7';
const SHELL_CACHE = `tata-ma-pravo-shell-${CACHE_VERSION}`;
const STATIC_CACHE = `tata-ma-pravo-static-${CACHE_VERSION}`;
const PUBLIC_CACHE = `tata-ma-pravo-public-${CACHE_VERSION}`;
const KNOWN_CACHES = [SHELL_CACHE, STATIC_CACHE, PUBLIC_CACHE];

const PRECACHE_ASSETS = [
  '/',
  '/offline.html',
  '/manifest.json',
  '/version.json',
  '/images/logo.webp',
  '/icon-192x192.png',
];

// Veřejné stránky dostupné offline přes app shell (React je vykreslí
// z uloženého shellu a veřejných dat; bez dat pravdivě řekne, že chybí).
const OFFLINE_PUBLIC_ROUTES = [
  '/', '/krizova-pomoc', '/sos-plan', '/pravni-poradna', '/prava',
  '/faq', '/clanky', '/novinky', '/partneri', '/metodika', '/kontakt',
  '/podpora', '/ospod', '/socialni-setreni', '/spis',
  '/nahlizeni-do-spisu', '/soud', '/soudni-rizeni', '/soudni-pruvodce',
  '/vykon-rozhodnuti', '/mareni-styku', '/znalecke-posudky', '/znalci',
  '/odvolani', '/opravne-prostredky', '/dovolani', '/ustavni-stiznost',
  '/mezinarodni-spory', '/umpod', '/unos-ditete', '/zdravotni-pece',
  '/zdravotni-dokumentace', '/skola', '/skolka', '/skolni-informace',
  '/zmena-skoly', '/kalkulacka-vyzivneho', '/o-projektu',
  '/dobrovolnictvi', '/pribehy', '/judikatura', '/formulare',
  '/changelog', '/historie-verzi', '/co-je-noveho', '/sofie', '/projekty',
  '/aplikace', '/apk', '/android', '/stahnout-aplikaci',
];

// Osobní/citlivé cesty: nikdy do cache, offline jen offline stránka.
const SENSITIVE_ROUTES = [
  '/api', '/auth', '/mfa', '/login', '/register', '/registrace',
  '/logout', '/admin', '/administrace', '/ai-admin', '/experimenty',
  '/private', '/portal', '/user-portal', '/dashboard', '/nastenka',
  '/team', '/spolek', '/muj-pripad', '/moje-slozka', '/pripad',
  '/coparent-hub', '/coparent', '/spolurodicovsky-hub',
];

// Jediná API, která smí do offline cache — veřejný obsah bez účtu.
// Porovnává se přesně/prefixem, vše ostatní z /api je network-only.
const PUBLIC_API_EXACT = ['/api/cms/articles', '/api/cms/faqs', '/api/partners'];
const PUBLIC_API_PREFIX = ['/api/cms/pages/slug/', '/api/pages/'];

const hasPrefix = (path, prefixes) =>
  prefixes.some((p) => path === p || path.startsWith(p.endsWith('/') ? p : p + '/'));
const isSensitive = (path) => hasPrefix(path, SENSITIVE_ROUTES);
const isPublicApi = (path) =>
  PUBLIC_API_EXACT.includes(path) || PUBLIC_API_PREFIX.some((p) => path.startsWith(p));
const isOfflinePublicRoute = (path) => hasPrefix(path, OFFLINE_PUBLIC_ROUTES);

async function precacheFresh(cache, url) {
  const response = await fetch(new URL(url, self.location.origin).href, { cache: 'no-store' });
  if (response && response.status === 200) await cache.put(url, response);
}

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  // Jednotlivě, ne addAll: jeden chybějící soubor nesmí shodit instalaci.
  // Vždy čerstvě ze sítě, ať se neprecachuje starý index po nasazení.
  await Promise.allSettled(PRECACHE_ASSETS.map((url) => precacheFresh(cache, url)));
  // Hashované JS/CSS z indexu — bez nich shell offline nenastartuje.
  // Při první návštěvě je prohlížeč stáhl ještě před aktivací SW,
  // takže v runtime cache být nemusí.
  try {
    const index = await cache.match('/');
    if (index) {
      const html = await index.clone().text();
      const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)]
        .map((m) => m[1]);
      const staticCache = await caches.open(STATIC_CACHE);
      await Promise.allSettled([...new Set(assets)].map((url) => precacheFresh(staticCache, url)));
    }
  } catch (e) { /* shell bez assetů pořád lepší než žádný SW */ }
}

// Zahřátí veřejného obsahu na vyžádání stránky („Připravit pro offline“
// i automaticky po přihlášení SW). Vrací počet uložených odpovědí.
async function warmPublicContent() {
  const cache = await caches.open(PUBLIC_CACHE);
  const urls = [...PUBLIC_API_EXACT];
  let saved = 0;
  await Promise.allSettled(urls.map(async (url) => {
    const response = await fetch(url);
    if (response && response.status === 200) {
      await cache.put(url, response.clone());
      saved += 1;
    }
  }));
  return saved;
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((n) => !KNOWN_CACHES.includes(n)).map((n) => caches.delete(n)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  const type = event.data && event.data.type;
  if (type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (type === 'WARM_OFFLINE') {
    event.waitUntil(warmPublicContent().then((saved) => {
      if (event.source) event.source.postMessage({ type: 'OFFLINE_WARMED', saved });
    }));
  }
});

function offlineJson() {
  return new Response(
    JSON.stringify({ error: 'Jste offline. Tato část portálu potřebuje připojení k internetu.', offline: true }),
    { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request).then((response) => {
    if (response && response.status === 200) {
      cache.put(request, response.clone());
    }
    return response;
  });
  if (cached) {
    network.catch(() => {});
    return cached;
  }
  return network;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // cizí zdroje neřešíme
  const path = url.pathname;

  // API: veřejný obsah SWR, ostatní network-only s pravdivým JSON offline.
  if (path.startsWith('/api/') || path === '/api') {
    if (isPublicApi(path)) {
      event.respondWith(staleWhileRevalidate(request, PUBLIC_CACHE)
        .catch(() => offlineJson()));
    } else {
      event.respondWith(fetch(request).catch(() => offlineJson()));
    }
    return;
  }

  // Navigace: network-first. Do cache se ukládá jen shell '/', nikdy
  // konkrétní (osobní) stránka. Offline: veřejná cesta -> shell,
  // citlivá cesta -> offline stránka, ostatní -> shell (SPA si poradí).
  if (request.mode === 'navigate') {
    event.respondWith(
      // Index vždy čerstvý ze sítě, jinak po nasazení odkazuje na smazané chunky.
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.status === 200 && !isSensitive(path)) {
            const clone = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put('/', clone));
          }
          return response;
        })
        .catch(async () => {
          if (isSensitive(path)) {
            return (await caches.match('/offline.html')) || offlineJson();
          }
          return (await caches.match('/')) || (await caches.match('/offline.html'));
        }),
    );
    return;
  }

  // Hashované statické assety a fonty: cache-first (název = verze).
  if (path.startsWith('/assets/') || path.startsWith('/fonts/')
      || /\.(?:js|css|woff2?|ttf)$/.test(path)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((response) => {
        if (response && response.status === 404 && path.startsWith('/assets/')) {
          // Chunk ze staré verze už na serveru není: stránka si sama obnoví cache.
          self.clients.matchAll({ type: 'window' }).then((list) => {
            list.forEach((c) => c.postMessage({ type: 'CHUNK_MISSING', url: request.url }));
          }).catch(() => {});
        }
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
        }
        return response;
      })),
    );
    return;
  }

  // Obrázky a ostatní veřejné soubory: SWR, ať offline nezůstane prázdno.
  if (!isSensitive(path)) {
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE)
      .catch(() => caches.match(request)));
  }
});

// Systémové (Web Push) notifikace
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'Táta má právo';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    tag: data.tag || data.category || 'tata-ma-pravo',
    data: { url: data.url || '/' },
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
    return clients.openWindow(url);
  }));
});
