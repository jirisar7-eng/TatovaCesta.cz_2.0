const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('=== TEST: PROPOJENÍ REGISTRU SUBJEKTŮ S MAPOU ===\n');


// Komponenty jsou po modularizaci rozdělené do podadresářů (mapa/, registr/,
// subjekty/, header/, portal/, dbStore/); test čte celý modul, ne jeden soubor.
function readRel(rel) { return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8'); }
function readDirRel(rel) {
  const dir = path.join(__dirname, '..', rel);
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && /\.(ts|tsx)$/.test(e.name))
    .map((e) => fs.readFileSync(path.join(dir, e.name), 'utf8'))
    .join('\n');
}

let passed = 0;
let total = 0;

function runTest(name, fn) {
  total++;
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err.message}`);
  }
}

// 1. Navigation items test
runTest('Navigation: "Mapa subjektů" exists directly below "Registr subjektů"', () => {
  const navContent = fs.readFileSync(path.join(__dirname, '../src/config/navigation.ts'), 'utf8');
  assert(navContent.includes("labelKey: 'Registr & Hodnocení subjektů'"), 'Must contain Registr & Hodnocení subjektů');
  assert(navContent.includes("labelKey: 'Mapa institucí a poraden'"), 'Must contain Mapa institucí a poraden');
  assert(navContent.includes("url: '/mapa-subjektu'"), 'Must link to /mapa-subjektu');
});

// 2. Public portal routing test
runTest('Routing: PublicPortal routes /mapa-subjektu to MapaSubjektuView', () => {
  const portalContent = readRel('src/components/public/PublicPortal.tsx');
  const routesContent = readRel('src/components/public/portal/routes.tsx');
  const legalRoutes = readRel('src/components/public/portal/legalAcademyRoutes.tsx');
  assert(portalContent.includes('renderPortalRoutes'), 'PublicPortal must delegate to renderPortalRoutes');
  assert(routesContent.includes('renderLegalAcademyRoutes(ctx)'), 'portal routes must include legal/academy section');
  assert(legalRoutes.includes("import { MapaSubjektuView } from '../MapaSubjektuView';"), 'Must import MapaSubjektuView');
  assert(legalRoutes.includes("slug === 'mapa-subjektu'"), 'Must route slug mapa-subjektu');
  assert(legalRoutes.includes('<MapaSubjektuView'), 'Must render MapaSubjektuView');
});

// 3. SubjektyMap component test
runTest('SubjektyMap: accepts selectedSubjektId and auto-centers map', () => {
  const mapContent = fs.readFileSync(path.join(__dirname, '../src/components/public/SubjektyMap.tsx'), 'utf8');
  assert(mapContent.includes('selectedSubjektId'), 'Must support selectedSubjektId prop');
});

// 4. Detail Modal "Zobrazit na mapě" link & missing location notice
runTest('Detail Modal: "Zobrazit na mapě" button & "Poloha tohoto subjektu zatím není dostupná" text', () => {
  const regContent = readRel('src/components/public/RegistrSubjektu.tsx') + readDirRel('src/components/public/registr');
  assert(regContent.includes('Zobrazit na mapě'), 'RegistrSubjektu must contain "Zobrazit na mapě"');
  assert(regContent.includes('Poloha tohoto subjektu zatím není dostupná'), 'RegistrSubjektu must show missing-location notice');
});

// 5. Dedicated MapaSubjektuView test
runTest('Dedicated View: MapaSubjektuView handles query params', () => {
  const viewContent = readRel('src/components/public/MapaSubjektuView.tsx') + readDirRel('src/components/public/mapa');
  assert(viewContent.includes("params.get('subject')"), 'Must parse subject query param');
});

// 6. DB Store
runTest('Database & Coordinates: Real geographic coordinates & Alena Mala present', () => {
  const dbContent = readRel('src/services/dbStore.ts');
  const subjektyContent = readRel('src/services/dbStore/subjekty.ts');
  const dataContent = readRel('src/data/nonOspodSubjekty.ts');
  assert(dbContent.includes("from './dbStore/subjekty'"), 'dbStore must import subjects from dbStore/subjekty');
  assert(subjektyContent.includes("from '../../data/nonOspodSubjekty'"), 'dbStore/subjekty must import nonOspodSubjekty data');
  assert(dataContent.includes('Alena Malá'), 'Must contain Alena Malá');
  assert(subjektyContent.includes('lat: item.lat') && subjektyContent.includes('lng: item.lng'), 'OSPOD subjects must carry real lat/lng coordinates');
});

// 7. SubjektManager
runTest('SubjektManager: UI contains lat/lng inputs and geocoding', () => {
  const adminContent = readRel('src/components/admin/SubjektManager.tsx') + readDirRel('src/components/admin/subjekty');
  assert(adminContent.includes('Zeměpisná šířka (Lat):'), 'Must contain Latitude input');
  assert(adminContent.includes('Zeměpisná délka (Lng):'), 'Must contain Longitude input');
  assert(adminContent.includes('handleGeocode'), 'Must contain geocoding handler');
});

// 8. Header Menu Merge
runTest('Header: properly merges NAVIGATION_ITEMS with API navigation via deduplicateNavItems', () => {
  const headerContent = readRel('src/components/Header.tsx') + readDirRel('src/components/header');
  assert(headerContent.includes("from './header/useHeader'"), 'Header must use useHeader hook');
  assert(headerContent.includes('deduplicateNavItems'), 'Must use deduplicateNavItems to merge navData with fallback items');
});

console.log(`\n========================================`);
console.log(`Summary: ${passed} / ${total} tests passed.`);


// 9. Backfill GPS script logic
runTest('Backfill GPS: detects dry-run and apply modes, validates city, skips invalid', () => {
  const backfillContent = fs.readFileSync(path.join(__dirname, '../scripts/backfill-gps.ts'), 'utf8');
  assert(backfillContent.includes('--dry-run'), 'Must support --dry-run flag');
  assert(backfillContent.includes('--apply'), 'Must support --apply flag');
  assert(backfillContent.includes('SUSPICIOUS_COORDS'), 'Must detect duplicate/suspicious coordinates');
  assert(backfillContent.includes('isSuspicious'), 'Must have logic to flag suspicious existing GPS');
  assert(backfillContent.includes('expectedCityNorm'), 'Must validate Nominatim result against expected city');
  assert(backfillContent.includes('SKIP'), 'Must skip subjects if coords cannot be safely validated');
  assert(backfillContent.includes('AUDIT_2026-08-22_GPS_BACKFILL.md'), 'Must generate audit report');
});

console.log(`\n========================================`);
console.log(`Summary: ${passed} / ${total} tests passed.`);

// 10. Backfill GPS XML Error handling
runTest('Backfill GPS: detects XML/HTML, handles HTTP errors, uses max retries, identifies ERROR vs SKIP', () => {
  const backfillContent = fs.readFileSync(path.join(__dirname, '../scripts/backfill-gps.ts'), 'utf8');
  assert(backfillContent.includes('res.ok'), 'Must verify HTTP response OK');
  assert(backfillContent.includes("res.headers.get('content-type')"), 'Must read content-type header');
  assert(backfillContent.includes('application/json'), 'Must strictly require JSON response');
  assert(backfillContent.includes('MAX_RETRIES = 2'), 'Must have retry limits');
  assert(backfillContent.includes("ERROR"), 'Must correctly separate ERROR from SKIP');
});

// 11. Backfill GPS 429 Rate Limit handling
runTest('Backfill GPS: detects HTTP 429, respects Retry-After, deduplicates queries, and aborts securely', () => {
  const backfillContent = fs.readFileSync(path.join(__dirname, '../scripts/backfill-gps.ts'), 'utf8');
  assert(backfillContent.includes('res.status === 429'), 'Must check for HTTP 429');
  assert(backfillContent.includes("res.headers.get('retry-after')"), 'Must check Retry-After header');
  assert(backfillContent.includes('MAX_GLOBAL_429'), 'Must have a safe limit for 429 retries');
  assert(backfillContent.includes('geocodeCache'), 'Must implement request deduplication/cache');
  assert(backfillContent.includes("status: 'RATE_LIMITED'"), 'Must correctly flag RATE_LIMITED status');
  assert(backfillContent.includes('globalAbort'), 'Must abort loop on systemic rate limit');
});

// 12. Backfill GPS Backoff Logic
runTest('Backfill GPS: backoff calculation respects minimum 15s and avoids 0ms', () => {
  const backfillContent = fs.readFileSync(path.join(__dirname, '../scripts/backfill-gps.ts'), 'utf8');
  assert(backfillContent.includes('sec > 0'), 'Must check if sec is greater than 0 to avoid 0ms');
  assert(backfillContent.includes('Math.max(15000,'), 'Must use Math.max to enforce minimum 15000ms');
  assert(backfillContent.includes('MAX_GLOBAL_429 = 1'), 'Must abort quickly on systemic 429');
});

if (passed === total) {
  console.log('✅ ALL MAP INTEGRATION TESTS PASSED!');
  process.exit(0);
} else {
  console.error('❌ SOME TESTS FAILED!');
  process.exit(1);
}
