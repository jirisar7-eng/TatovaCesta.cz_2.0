import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

// P0 směna 18. 12. 2026 — statické regresní testy doložených nálezů.
// Runtime chování (živý server, DB) je NOT_VERIFIED, tady se hlídá kód.

const read = (p: string) => fs.readFileSync(p, 'utf8');

test('sync-modules a test-report nejsou veřejné', () => {
  const server = read('server.ts');
  assert.match(server, /app\.post\('\/api\/admin\/pages\/sync-modules', requireAuth/);
  assert.match(server, /app\.use\('\/test-report', requireAuth/);
  assert.ok(!server.includes('cdn.tailwindcss.com'), 'žádný CDN skript v test-report fallbacku');
});

test('JWT secret: žádný známý fallback, produkce fail-closed', () => {
  const server = read('server.ts');
  assert.ok(!/process\.env\.JWT_SECRET\s*=\s*'dev3-/.test(server));
  const auth = read('src/services/authService.ts');
  assert.match(auth, /KNOWN_INSECURE_JWT_SECRET/);
  assert.match(auth, /NODE_ENV === 'production'/);
  assert.match(auth, /crypto\.randomBytes\(48\)/);
});

test('bezpečnostní hlavičky a health bez úniku detailů', () => {
  const server = read('server.ts');
  assert.match(server, /Permissions-Policy/);
  assert.match(server, /Cross-Origin-Opener-Policy/);
  assert.match(server, /app\.disable\('x-powered-by'\)/);
  assert.ok(!server.includes('dockerImageDigest: process.env'), 'health nesmí vracet docker digest');
  assert.ok(!server.includes('dbStatus = `error:'), 'health nesmí vracet chybu DB');
});

import { safeLocalReturnUrl, escapeHtml, jsonForInlineScript } from '../src/utils/oauthPopupSecurity';

test('OAuth returnUrl: jen lokální cesta, žádný open redirect', () => {
  assert.equal(safeLocalReturnUrl('/portal'), '/portal');
  assert.equal(safeLocalReturnUrl('/pravni-dokumenty?doc=x'), '/pravni-dokumenty?doc=x');
  assert.equal(safeLocalReturnUrl('https://evil.example'), '/dashboard');
  assert.equal(safeLocalReturnUrl('//evil.example'), '/dashboard');
  assert.equal(safeLocalReturnUrl('javascript:alert(1)'), '/dashboard');
  assert.equal(safeLocalReturnUrl('/\\evil.example'), '/dashboard');
  assert.equal(safeLocalReturnUrl(undefined), '/dashboard');
  assert.equal(safeLocalReturnUrl(42), '/dashboard');
});

test('OAuth popup: escapování a postMessage jen na vlastní origin', () => {
  assert.equal(escapeHtml('<img src=x onerror="1">'), '&lt;img src=x onerror=&quot;1&quot;&gt;');
  assert.ok(!jsonForInlineScript({ name: '</script><script>1' }).includes('</script>'));
  const auth = read('src/routes/authRoutes.ts');
  assert.ok(!auth.includes("postMessage(authData, '*')"));
  assert.match(auth, /postMessage\(authData, window\.location\.origin\)/);
  for (const f of ['src/context/AuthContext.tsx', 'src/components/public/LoginPage.tsx']) {
    const src = read(f);
    assert.match(src, /event\.origin !== window\.location\.origin/, f);
    assert.ok(!src.includes("endsWith('.run.app')"), f);
  }
});

import { resolveConsentTargetUserId } from '../src/utils/consentTarget';

test('souhlas nelze zapsat za cizího uživatele', () => {
  assert.equal(resolveConsentTargetUserId(undefined, 'cizi-id'), null);
  assert.equal(resolveConsentTargetUserId({ id: 'ja', role: 'USER' }, 'cizi-id'), 'ja');
  assert.equal(resolveConsentTargetUserId({ id: 'ja', role: 'USER' }, undefined), 'ja');
  assert.equal(resolveConsentTargetUserId({ id: 'admin', role: 'ADMIN' }, 'cizi-id'), 'cizi-id');
  assert.equal(resolveConsentTargetUserId({ id: 'super', role: 'SUPER_ADMIN' }, 'cizi-id'), 'cizi-id');
  const legal = read('src/routes/legalGdprRoutes.ts');
  assert.match(legal, /router\.post\('\/api\/legal\/accept', requireAuth/);
});

import { isValidRole, isValidTicketStatus, isValidSettingKey, validBooleanField, clampDaysValid } from '../src/services/agentApiValidation';

test('agentní API validace: role, status, klíče, boolean, platnost tokenu', () => {
  assert.equal(isValidRole('SUPER_ADMIN'), true);
  assert.equal(isValidRole('HACKER'), false);
  assert.equal(isValidRole(42), false);
  assert.equal(isValidTicketStatus('open'), true);
  assert.equal(isValidTicketStatus('whatever'), false);
  assert.equal(isValidSettingKey('site.title'), true);
  assert.equal(isValidSettingKey('experimental.approved_users'), false);
  assert.equal(isValidSettingKey('mailcow.api_key'), false);
  assert.equal(isValidSettingKey('../etc/passwd'), false);
  assert.equal(validBooleanField('false'), undefined, "řetězec 'false' nesmí publikovat");
  assert.equal(validBooleanField(false), false);
  assert.equal(clampDaysValid(100000), 365);
  assert.equal(clampDaysValid(-5), 1);
  assert.equal(clampDaysValid('x'), 90);
});

test('veřejné zápisy mají rate-limit a limity, upload má strop', () => {
  for (const f of ['src/routes/complianceRoutes.ts', 'src/routes/forumRoutes.ts', 'src/routes/system.ts']) {
    assert.match(read(f), /publicWriteRateLimiter/, f);
  }
  for (const f of ['src/routes/coparentRoutes.ts', 'src/routes/caseRoutes.ts', 'src/routes/caseCareRoutes.ts']) {
    assert.match(read(f), /limits: \{ fileSize:/, f);
  }
  assert.match(read('src/routes/system.ts'), /timingSafeEqual\(Buffer\.from\(headerSecret\)/);
});

import { resolveSafeUploadPath, isPdfBuffer } from '../src/utils/safeUploadPath';

test('pdf-file: žádný path traversal ven z uploads/', () => {
  assert.equal(resolveSafeUploadPath('../../.env', '/srv/app'), null);
  assert.equal(resolveSafeUploadPath('uploads/../../.env', '/srv/app'), null);
  assert.equal(resolveSafeUploadPath('..%2f..%2fsecret.pdf', '/srv/app'), null);
  assert.equal(resolveSafeUploadPath('studie.pdf', '/srv/app'), '/srv/app/uploads/studie.pdf');
  assert.equal(resolveSafeUploadPath('uploads/studie.pdf', '/srv/app'), '/srv/app/uploads/studie.pdf');
  assert.equal(resolveSafeUploadPath('obrazek.png', '/srv/app'), null);
  assert.equal(isPdfBuffer(Buffer.from('%PDF-1.7')), true);
  assert.equal(isPdfBuffer(Buffer.from('<html>')), false);
});

import { filterPublished, isVisiblePublished } from '../src/utils/publishedVisibility';

test('nepublikovaný obsah nevidí veřejnost, admin ano', () => {
  const items = [{ id: '1', published: true }, { id: '2', published: false }, { id: '3' }];
  assert.deepEqual(filterPublished(items, undefined).map((i) => i.id), ['1', '3']);
  assert.deepEqual(filterPublished(items, { role: 'USER' }).map((i) => i.id), ['1', '3']);
  assert.deepEqual(filterPublished(items, { role: 'ADMIN' }).map((i) => i.id), ['1', '2', '3']);
  assert.equal(isVisiblePublished({ published: false }, undefined), false);
  assert.equal(isVisiblePublished({ published: false }, { role: 'CONTENT_MANAGER' }), true);
  assert.match(read('src/routes/legalGdprRoutes.ts'), /router\.get\('\/api\/settings', requireAuth/);
});

test('SEO/a11y základy a https URL z Controlu', () => {
  const html = read('index.html');
  assert.match(html, /name="description"/);
  assert.match(html, /rel="canonical"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /<noscript>/);
  assert.match(read('src/App.tsx'), /Přeskočit na hlavní obsah/);
  assert.match(read('src/components/header/StandardControls.tsx'), /aria-expanded=\{mobileMenuOpen\}/);
  assert.match(read('src/routes/ecosystemRoutes.ts'), /isHttpsUrl/);
});

test('quick-create nesmí obejít guard SUPER_ADMIN', () => {
  const src = read('src/routes/adminUsersRoutes.ts');
  assert.match(src, /Pouze SUPER_ADMIN může vytvořit účet SUPER_ADMIN/);
  assert.match(src, /isValidRole\(assignedRole\)/);
});
