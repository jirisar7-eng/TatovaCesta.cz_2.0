process.env.NODE_ENV = 'test';
// Testy bezi nad in-memory/fake daty, ne nad realnou DB. Fail-closed
// auth (P0 auditora 20. 12. 2026) spravne povazuje nastavenou
// DATABASE_URL za nakonfigurovanou DB a bez overene AuthSession
// identitu odmita; dummy DATABASE_URL z CI proto shazovala testy
// na 401. Dummy URL patri jen krokum prisma validate/generate,
// ne testovacim procesum. Produkcni ochrana se tim neoslabuje:
// v produkci test runner nebezi a DATABASE_URL zustava nastavena.
delete process.env.DATABASE_URL;
import { spawnSync } from 'child_process';
import { readdirSync } from 'fs';
import { join } from 'path';
import { randomBytes } from 'crypto';

console.log('--- TÁTA MÁ PRÁVO : TEST RUNNER ---');

// Tests run directly on the host, outside Docker.
// Never use the production JWT secret for the test suite.
if (true) {
  process.env.JWT_SECRET = process.env.JWT_SECRET || randomBytes(32).toString('hex');
}


const tests = [
  { cmd: 'node', args: ['--test', 'test/main.test.cjs'], name: 'Static & Security Integrity (PWA, Disclaimers, Auth, RBAC)' },
  // Živý test proti běžícímu serveru na :3000 – jen s LIVE_TESTS=1, jinak by CI padalo bez serveru.
  ...(process.env.LIVE_TESTS === '1' ? [{ cmd: 'node', args: ['run_security_tests.cjs'], name: 'Security & Audit Integrations (live)' }] : []),
  { cmd: 'npx', args: ['tsx', '--test', 'tests/state-admin-p1-p2.test.js'], name: 'State Administration API Hub (P1 & P2 Connectors)' },
  { cmd: 'node', args: ['scripts/test-mapa-subjektu.cjs'], name: 'Mapa Subjektů & Registr Integration' },
  { cmd: 'npx', args: ['tsx', '--test', 'tests/judgment-case-sync.test.ts'], name: 'Judgment AI Extractor -> Case Persistence Integration' },
  { cmd: 'npx', args: ['tsx', '--test', 'tests/care-occurrence-engine.test.ts'], name: 'Care Occurrence Engine & Calendar Integration' },
  { cmd: 'npx', args: ['tsx', '--test', 'tests/judgment-ai-extractor-fallback.test.ts'], name: 'AI Extractor Local PDF Fallback & Deterministic Extraction (20 Tests)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/branding-and-svg.test.ts'], name: 'Branding API & Secure SVG Sanitization' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/branding-api.test.ts'], name: 'Branding API Integration' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/prisma-fail-closed.test.ts'], name: 'Prisma Fail-Closed Security & Read-Only Fallback' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/startup-db-safety.test.ts'], name: 'Startup & Deployment DB Safety (Zero Schema Mutation on Startup)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/release-parity.test.ts'], name: 'DevOps Release Parity & Production Safety (P0)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/analytics-2-user-journey.test.ts'], name: 'Analytics 2.0 (User Journey, Funnels, Search Intelligence & Zero-PII)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/ai-provider-consistency.test.ts'], name: 'AI Provider Consistency & Failover (P0.1 Hardening)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/ai-p0p1-hardening.test.ts'], name: 'AI P0/P1 Hardening (registr, sensitiveData, sourceText, pravdivé chyby)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/p0-2-1-ai-forms-source-fidelity.test.ts'], name: 'AI Forms Source Fidelity (P0.2.1)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/p0-2-3-model-compatibility.test.ts'], name: 'AI Provider Model Compatibility (P0.2.3)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/navigation-consolidation-phase02.test.ts'], name: 'Navigation Consolidation & Visibility (Phase 02)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/admin-shell-phase03b.test.ts'], name: 'Admin Shell Information Architecture & RBAC (Phase 03B)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/admin-shell-phase03c.test.ts'], name: 'Admin Shell Cleanup, Deep-Linking & Polish (Phase 03C)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/team-center-phase04c.test.ts'], name: 'Team Center Foundation & Granular RBAC (Phase 04C)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/team-center-phase04e-security-regression.test.ts'], name: 'Team Center Security Regression & Production Readiness (Phase 04E)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/auth-remediation-phase05b.test.ts'], name: 'Auth, Session & MFA Security Remediation & Isolation (Phase 05B)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/public-navigation-phase06b.test.ts'], name: 'Public Navigation Unification & Legacy Merge Fix (Phase 06B)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/offline-security.test.ts'], name: 'Secure Offline Storage Foundation (Phase 18B)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/pwa-install-prompt.test.ts'], name: 'PWA Install Experience (Phase 18.5)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/passkey-error-handling.test.ts'], name: 'Passkey & WebAuthn Error Handling (Phase 19)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/alimonyCalculator.test.ts'], name: 'Alimony Calculator Unit Tests (Phase 8/10)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/case-submission-drafts-phase21-1.test.ts'], name: 'Case Submission Drafts & Versioning (Phase 21.1)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/offline-sync-queue-phase21-2.test.ts'], name: 'Offline Sync Queue & Conflict Resolution (Phase 21.2)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/pwa-offline-sync-ui-phase22.test.ts'], name: 'PWA Offline Vault Sync UI & Integration (Phase 22)' }
  , { cmd: 'npx', args: ['vitest', 'run', 'tests/unified-agent-registry-phase1a.test.ts'], name: 'Unified Agent Registry & Capability Catalog (Phase 1A)' }
  , { cmd: 'npx', args: ['vitest', 'run', 'tests/agent-authorization-contract-phase1b.test.ts'], name: 'Agent Authorization Contract & Single Authority (Phase 1B)' }
  , { cmd: 'npx', args: ['vitest', 'run', 'tests/agent-documentation-phase1b0.test.ts'], name: 'Agent Documentation Contract & Catalog Verification (Phase 1B-0)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/test_subject_moderation.ts'], name: 'Registr & Hodnocení Subjektů Moderation & Security' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/test_subject_verified_info.ts'], name: 'Subject Verified Information System (P0 Foundation & Security)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/mapa-subjektu-verified-profile-geocode.test.ts'], name: 'Mapa Subjektů Verified Profile & Geocode Security (Phase 05A)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/mapa-subjektu-advanced-filters.test.ts'], name: 'Mapa Subjektů Pokročilé Filtry (GAP-02 FÁZE A)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/soudy-data-population.test.ts'], name: 'Soudy ČR Verified Data Population Pipeline & Provenance (MASTER-IMPLEMENT-07A)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/nonospod-advokati-acquisition.test.ts'], name: 'ČAK Official Acquisition Pipeline & Four-Eyes Verification (MASTER-IMPLEMENT-07C-2)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/legal-pack-2-0-draft-preview.test.ts'], name: 'Legal Pack 2.0 DEV3 Draft Preview & Isolation (TMPR-021)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/legal-pack-2-0-ssot.test.ts'], name: 'Legal Pack 2.0 Single Source of Truth (SSOT) & Generator (TMPR-022)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/legal-pack-2-0-terms-expansion.test.ts'], name: 'Legal Pack 2.0 Terms of Use Deep Expansion (TMPR-023)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/gdpr-security-remediation-phase025.test.ts'], name: 'GDPR Security Remediation & Terms SSOT Verification (TMPR-025)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/sofie-chat-fronta.test.ts'], name: 'Sofie Chat Queue, Scopes & Retention Sweep' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/hybridni-chat.test.ts'], name: 'Hybrid Chat (Instant AI + Sofie Queue)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/sofie-chat-okno.test.ts'], name: 'Sofie Chat Window on Queue (Polling, Truthful States)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/audit-realneho-uzivatele-2026-12-19.test.ts'], name: 'Audit reálného uživatele 19. 12. 2026 (nálezy a opravy)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/otisk-passkey-bez-2fa.test.ts'], name: 'Otisk prstu (passkey) bez dalšího 2FA kódu' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/email-notifikace.test.ts'], name: 'E-mailové notifikace napojené na všechny události' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/studie-synchronizace-do-db.test.ts'], name: 'Studie: synchronizace publikovaných studií do DB (E2E oprava)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/obsah-projekt-zastarele.test.ts'], name: 'Obsah & Projekt: žádná zastaralá tvrzení, majitel vidí data' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/statni-data-sparql-jistic.test.ts'], name: 'Státní data: NKOD SPARQL jistič, bez 20s čekání' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/mapa-subjektu-propracovana.test.ts'], name: 'Mapa subjektů propracovaná (nejbližší, shluky, hledání)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/registr-rozsireni.test.ts'], name: 'Registr rozšířený: policie, státní zastupitelství, instituce' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/registr-odbornici-overeni.test.ts'], name: 'Registr odborníci: ověření znalci, advokáti, poradny + souřadnice' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/registr-pruchod-jeden-zdroj.test.ts'], name: 'Registr průchod: jeden zdroj pravdy, kategorie, řazení' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/registr-pruchod-data.test.ts'], name: 'Registr průchod: data z oficiálních seznamů, počty registr/mapa' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/registr-mezery-coparent-dedupe.test.ts'], name: 'Registr mezery pravdivě + CoParent duplicity dedupeKey' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/coparent-vydaj-rozsudek-409.test.ts'], name: 'CoParent výdaj dedupeKey atomicky + import rozsudku P2002 na 409' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/judgment-ml-fallback.test.ts'], name: 'Import rozsudku: lokální ML fallback při selhání AI' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/judgment-vyrok-pdf.test.ts'], name: 'Import rozsudku: výrok je autorita, ne odůvodnění (PDF)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/majitel-pristup-admin.test.ts'], name: 'Přístup majitele SUPER_ADMIN_OWNER do administrace (GitHub Publisher)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/admin-prehled-vylepseny.test.ts'], name: 'Přehled administrace: živý stav, role, pravdivé texty' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/coparent-pozvanky-email.test.ts'], name: 'CoParent pozvánky e-mailem, viditelný kód, všechny role' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/coparent-role-prava.test.ts'], name: 'CoParent práva rolí (mediátor/advokát jen čtení+komunikace) a nový kód pozvánky' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/nacitaci-obrazovka.test.ts'], name: 'Načítací obrazovka ve vzhledu portálu, tipy vždy, světlá i tmavá' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/predani-z-rozvrhu.test.ts'], name: 'Naplánovaná předání jen z rozvrhu rozsudku, do budoucna a bez duplicit' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/rozsudek-prepis-historie.test.ts'], name: 'Nový rozsudek přepíše aktuální údaje, původní v historii, čisté jméno dítěte' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/externi-pravni-api.test.ts'], name: 'Externí právní API: EUR-Lex, HUDOC, datové schránky ISDS' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/mapy-trezor-konfigurace.test.ts'], name: 'Mapy.cz API a tajemství z trezoru jako konfigurace backendu' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/trezor-otisk-stepup.test.ts'], name: 'Trezor vyžaduje otisk prstu (step-up passkey, i tablet)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/judgment-clamav-attestation.test.ts'], name: 'Audit 01 6. kolo: parse/apply/getJudgments ClamAV atestace fail-closed' }
  , { cmd: 'npx', args: ['vitest', 'run', 'tests/night-shift-core.test.ts'], name: 'Nocni smena: outbox, auth tokeny, audit bez PII' }
  , { cmd: 'npx', args: ['vitest', 'run', 'tests/night-shift-audit-fixes.test.ts'], name: 'Nocni smena: opravy nalezu auditora (AuthSession, outbox, audit retez, StoredFile)' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/parse-judgment-http.test.ts'], name: 'Audit 01 7. kolo: HTTP parse-judgment, presna ClamAV odpoved, uklid MinIO po selhani atestace' }
  , { cmd: 'npx', args: ['vitest', 'run', 'tests/auditor-blockers-20261220.test.ts'], name: 'Auditor blokatory: fail-closed auth, transakcni reset, outbox fencing, StoredFile vlastnictvi' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/hierarchie-roli-majitel.test.ts'], name: 'Hierarchie rolí v backendu: majitel a e-Sbírka manuální sync, fail-closed' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/nocni-smena-administrace-qa-role.test.ts'], name: 'Nocni smena: administrace duplicity, placeholdery, QA role z URL' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/admin-rbac-http.test.ts'], name: 'Administrace RBAC HTTP 401/403 + placeholdery Copilota a verejne analytiky' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/nocni-smena-qa-rbac-inventura.test.ts'], name: 'Nocni smena: QA jen dokonceny beh, inventura admin API RBAC, ControlPlane fail-closed' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/microsoft-oauth-podpis-inventura-route.test.ts'], name: 'Audit 16 P1: Microsoft OAuth podpis JWKS a issuer, inventura router.route' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/oidc-nonce-claimy-placeholdery.test.ts'], name: 'OIDC nonce, povinne claimy, discovery issuer, QA placeholdery pryc' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/google-iat-falesna-data.test.ts'], name: 'Google iat hranice, zadny vymy sleny audit trace ani telemetrie' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/telemetrie-null-success-iat-runtime.test.ts'], name: 'Telemetrie null misto nuly, skutecny success, ACTIVE krok, iat runtime' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/latence-uplna-sada-falesna-data.test.ts'], name: 'Latence jen z uplne sady, zadna falesna data v telemetrii' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/telemetrie-kruhovy-buffer-2000.test.ts'], name: 'Audit 21 P2: kruhovy buffer telemetrie pres 2000, vytlacene zaznamy null' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/telemetrie-limit-mapy-falesna-data.test.ts'], name: 'Audit 22 P2: limit mapy telemetrie, preteceni, zadna falesna kvota' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/administrace-qa-neznama-data.test.ts'], name: 'Administrace a QA: nezname neni 0 ani 100' }
  , { cmd: 'npx', args: ['tsx', '--test', 'tests/verejne-sliby-placeholdery.test.ts'], name: 'Verejne sliby pravdive, placeholder nelze publikovat' }
];

let failed = false;

for (const t of tests) {
  console.log(`\n=============================================================`);
  console.log(`>>> RUNNING: ${t.name}`);
  console.log(`=============================================================`);

  const res = spawnSync(t.cmd, t.args, { stdio: 'inherit' });

  if (res.status !== 0) {
    console.error(`\n❌ [FAILED] ${t.name}`);
    failed = true;
  } else {
    console.log(`\n✅ [PASS] ${t.name}`);
  }
}

if (failed) {
  console.error('\n🚨 SOME TESTS FAILED.');
  process.exit(1);
} else {
  console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY.');
  process.exit(0);
}
