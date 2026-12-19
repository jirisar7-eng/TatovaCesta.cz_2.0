import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ANDROID_APP_ALIASES,
  ANDROID_APP_PATH,
  androidApp,
} from '../src/config/androidApp';
import { APP_VERSION } from '../src/config/appVersion';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

// Stránka je veřejná na /aplikace (aliasy /apk, /android,
// /stahnout-aplikaci), bez přihlášení a záměrně mimo CMS.
assert.equal(ANDROID_APP_PATH, '/aplikace');
assert.deepEqual(
  [...ANDROID_APP_ALIASES],
  ['aplikace', 'apk', 'android', 'stahnout-aplikaci'],
);
const routes = read('src/components/public/portal/aboutComplianceRoutes.tsx');
for (const slug of ANDROID_APP_ALIASES) {
  assert.ok(routes.includes(`slug === '${slug}'`), `routa ${slug}`);
}
assert.ok(routes.includes('<AndroidAppPage'));
assert.ok(
  !routes.split("slug === 'aplikace'")[1].split('return null')[0].includes('CmsPageRenderer'),
);

// Údaje APK sedí s verzí portálu a strojově čitelnými metadaty.
assert.equal(androidApp.version, APP_VERSION);
const pkg = JSON.parse(read('package.json'));
assert.equal(androidApp.version, pkg.version);
const metadata = JSON.parse(read('public/android-app.json'));
assert.equal(metadata.version, androidApp.version);
assert.equal(metadata.versionCode, androidApp.versionCode);
assert.equal(metadata.package, androidApp.packageName);
assert.equal(metadata.fileName, androidApp.fileName);
assert.equal(metadata.sizeBytes, androidApp.sizeBytes);
assert.equal(metadata.sha256, androidApp.sha256);
assert.equal(metadata.downloadUrl, androidApp.downloadUrl);
assert.equal(metadata.notes.cs, androidApp.notesCs);
assert.equal(metadata.notes.sk, androidApp.notesSk);
assert.match(androidApp.sha256, /^[a-f0-9]{64}$/);
assert.ok(androidApp.downloadUrl.startsWith('https://'));
assert.ok(androidApp.downloadUrl.endsWith(`/${androidApp.fileName}`));

// Stránka uvádí všechny povinné detaily a pravdivé hranice.
const page = read('src/components/public/AndroidAppPage.tsx');
for (const needle of [
  'canonicalPath={ANDROID_APP_PATH}',
  'androidApp.downloadUrl',
  'androidApp.sha256',
  'androidApp.notesCs',
  'androidApp.notesSk',
  'Instalace krok za krokem',
  'Oprávnění a soukromí',
  'Co je dobré vědět',
  'min-h-[44px]',
]) {
  assert.ok(page.includes(needle), `stránka obsahuje: ${needle}`);
}
assert.ok(!page.includes('text-xs'));
const allText = JSON.stringify(androidApp);
for (const keyword of [
  'offline',
  'DownloadManager',
  'INTERNET',
  'ACCESS_NETWORK_STATE',
  'Google Play',
  'Web Push',
  'nejsou právní poradenství',
  'debug podpis',
  'čeká na opakovaný test na zařízení',
]) {
  assert.ok(allText.includes(keyword), `informace APK obsahují: ${keyword}`);
}
assert.ok(!allText.includes('SUPER_ADMIN'));
assert.ok(!allText.includes('Orion'));
assert.ok(!allText.includes('Copilot'));

// Najitelnost: menu, mapa stránek, sitemap zdroj, offline seznam
// a patička v desktopové i mobilní variantě.
const nav = read('src/config/navigation.ts');
assert.ok(
  nav.includes("labelKey: 'Android aplikace — stažení APK', url: '/aplikace'"),
);
const sitemapPage = read('src/components/public/SitemapPage.tsx');
assert.ok(sitemapPage.includes("path: '/aplikace'"));
const aiContext = read('src/services/aiContextService.ts');
assert.ok(aiContext.includes("publicMap.set('aplikace'"));
const sw = read('public/sw.js');
for (const path of ['/aplikace', '/apk', '/android', '/stahnout-aplikaci']) {
  assert.ok(sw.includes(`'${path}'`), `offline cesta ${path}`);
}
const footer = read('src/components/Footer.tsx');
const footerLinks = footer.split("handleNav('/aplikace')").length - 1;
assert.ok(footerLinks >= 2, 'odkaz na aplikaci v desktopové i mobilní patičce');
assert.ok(footer.includes('Android aplikace — APK'));

console.log('verejne-informace-apk: PASS');
