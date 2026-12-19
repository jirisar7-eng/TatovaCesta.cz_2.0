import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (p: string) => readFileSync(p, 'utf8');

// --- Service worker spuštěný s mock cache a sítí ---
const listeners: Record<string, Function> = {};
const stores = new Map<string, Map<string, Response>>();
let network: (url: string) => Promise<Response> = async () => {
  throw new Error('offline');
};
const cacheFor = (name: string) => {
  if (!stores.has(name)) stores.set(name, new Map());
  const store = stores.get(name)!;
  const key = (req: any) => (typeof req === 'string' ? new URL(req, 'https://tatovacesta.cz').href : req.url);
  return {
    add: async (url: string) => {
      const res = await network(new URL(url, 'https://tatovacesta.cz').href);
      if (!res.ok) throw new Error(`add ${url} ${res.status}`);
      store.set(key(url), res);
    },
    put: async (req: any, res: Response) => { store.set(key(req), res); },
    match: async (req: any) => store.get(key(req))?.clone(),
  };
};
const sandbox: any = {
  console, URL, Response, JSON, Promise, Set, Map,
  location: { origin: 'https://tatovacesta.cz' },
  skipWaiting: async () => {},
  clients: { claim: async () => {}, matchAll: async () => [], openWindow: async () => {} },
  registration: { showNotification: async () => {} },
  caches: {
    open: async (name: string) => cacheFor(name),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (req: any) => {
      for (const name of stores.keys()) {
        const hit = await cacheFor(name).match(req);
        if (hit) return hit;
      }
      return undefined;
    },
  },
  fetch: (req: any) => network(typeof req === 'string' ? req : req.url),
  addEventListener: (type: string, fn: Function) => { listeners[type] = fn; },
};
sandbox.self = sandbox;
vm.runInNewContext(read('public/sw.js'), sandbox);

const fire = async (type: string, event: any) => {
  let waited: Promise<any> | undefined;
  let responded: Promise<any> | undefined;
  listeners[type]({
    ...event,
    waitUntil: (p: Promise<any>) => { waited = p; },
    respondWith: (p: Promise<any>) => { responded = p; },
  });
  if (waited) await waited;
  return responded ? await responded : undefined;
};
const req = (path: string, mode = 'cors') => ({
  url: `https://tatovacesta.cz${path}`, method: 'GET', mode,
});

// Instalace online: precache shellu i hashovaných assetů z indexu,
// jeden chybějící soubor instalaci neshodí.
network = async (url: string) => {
  if (url.endsWith('/version.json')) return new Response('ne', { status: 404 });
  if (url === 'https://tatovacesta.cz/') {
    return new Response('<script src="/assets/index-abc.js"></script><link href="/assets/index-def.css">');
  }
  return new Response(`obsah ${url}`);
};
await fire('install', {});
const allCached = [...stores.values()].flatMap((s) => [...s.keys()]);
assert.ok(allCached.some((u) => u.endsWith('/assets/index-abc.js')), 'JS asset precachován');
assert.ok(allCached.some((u) => u.endsWith('/assets/index-def.css')), 'CSS asset precachován');
assert.ok(allCached.some((u) => u.endsWith('/offline.html')), 'offline stránka precachována');

// Offline: veřejná stránka dostane shell, citlivá offline stránku.
network = async () => { throw new Error('offline'); };
const publicNav = await fire('fetch', { request: req('/krizova-pomoc', 'navigate') });
assert.match(await publicNav.text(), /index-abc/, 'veřejná stránka offline = shell');
const sensitiveNav = await fire('fetch', { request: req('/portal/zpravy', 'navigate') });
assert.match(await sensitiveNav.text(), /offline\.html/, 'osobní stránka offline = offline stránka, ne cache');

// Offline API: soukromé pravdivé JSON 503, ne HTML.
const privateApi = await fire('fetch', { request: req('/api/private-messages') });
assert.equal(privateApi.status, 503);
assert.equal((await privateApi.json()).offline, true);

// Veřejné API: online se uloží, offline se vrátí uložená verze.
network = async () => new Response(JSON.stringify([{ slug: 'clanek' }]), { status: 200 });
const onlineArticles = await fire('fetch', { request: req('/api/cms/articles') });
assert.equal((await onlineArticles.json())[0].slug, 'clanek');
network = async () => { throw new Error('offline'); };
const offlineArticles = await fire('fetch', { request: req('/api/cms/articles') });
assert.equal((await offlineArticles.json())[0].slug, 'clanek', 'články offline z cache');

// Navigace na osobní stránku se nikdy neuloží do cache.
network = async () => new Response('osobní obsah');
await fire('fetch', { request: req('/portal/profil', 'navigate') });
const after = [...stores.values()].flatMap((s) => [...s.keys()]);
assert.ok(!after.some((u) => u.includes('/portal')), 'osobní stránka není v cache');

// --- Offline stránka webu i APK: krizová čísla, odkazy, auto-obnova ---
for (const page of ['public/offline.html', 'android/app/src/main/assets/offline.html']) {
  const html = read(page);
  for (const tel of ['tel:112', 'tel:150', 'tel:155', 'tel:158']) assert.ok(html.includes(tel), `${page} ${tel}`);
  assert.match(html, /\/krizova-pomoc/);
  assert.match(html, /addEventListener\('online'/);
  assert.match(html, /min-height:48px/);
}

// --- Banner a zahřátí cache v aplikaci ---
const banner = read('src/components/common/OfflineBanner.tsx');
assert.match(banner, /Jste offline/);
assert.match(banner, /WARM_OFFLINE/);
assert.match(read('src/App.tsx'), /<OfflineBanner \/>/);

// --- APK: přibalená offline stránka, návrat připojení, oprávnění ---
const main = read('android/app/src/main/java/cz/tatovacesta/tatamapravo/MainActivity.java');
assert.match(main, /getAssets\(\)\.open\("offline\.html"\)/);
assert.match(main, /loadDataWithBaseURL\(HOME_URL/);
assert.match(main, /registerNetworkCallback/);
assert.match(main, /onAvailable/);
assert.match(main, /LOAD_DEFAULT/);
assert.ok(existsSync('android/app/src/main/assets/offline.html'));
assert.match(read('android/app/src/main/AndroidManifest.xml'), /ACCESS_NETWORK_STATE/);
assert.match(read('android/scripts/build-apk.sh'), /-A "\$ANDROID_DIR\/app\/src\/main\/assets"/);

console.log('offline-rezim-apk-web: PASS');
