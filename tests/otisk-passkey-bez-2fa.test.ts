import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PasskeyService } from '../src/services/passkeyService';
import { USER_MANUAL_SECTIONS } from '../src/config/userManual';

// Jiří 19. 12. 2026: „Když se přihlásím otiskem prstu, tak nebude
// vyžadovat dvoufázové ověření (2FA).“ Passkey s povinným ověřením
// uživatele (otisk/obličej/PIN) je sám dvoufaktorový, TOTP kód se po
// něm znovu nevyžaduje. Heslo a Google/Microsoft 2FA dál vyžadují.

test('passkey možnosti vyžadují ověření uživatele (otisk/obličej/PIN)', async () => {
  const auth = await PasskeyService.generateAuthOptions('tatovacesta.cz');
  assert.equal(auth.userVerification, 'required');

  const reg = await PasskeyService.generateRegOptions(
    'user-1', 'uzivatel@example.cz', 'Uživatel', 'tatovacesta.cz', [],
  );
  assert.equal(reg.authenticatorSelection?.userVerification, 'required');
  assert.equal(reg.authenticatorSelection?.residentKey, 'required');
});

test('ověření odpovědi bez ověření uživatele neprojde', () => {
  const service = readFileSync('src/services/passkeyService.ts', 'utf8');
  assert.equal((service.match(/requireUserVerification: true/g) || []).length, 2);
  assert.ok(!service.includes('requireUserVerification: false'));
  assert.ok(!service.includes("userVerification: 'preferred'"));
});

test('po otisku se TOTP kód znovu nevyžaduje, token nese splněné MFA', () => {
  const routes = readFileSync('src/routes/authSecurity/passkeyRoutes.ts', 'utf8');
  // MFA krok jen když ověření uživatele neproběhlo (obrana do hloubky).
  assert.match(routes, /user\.totpEnabled && !verification\.authenticationInfo\.userVerified/);
  // Session token po otisku má mfaVerified, jinak by ho middleware
  // (checkUserStatusAndMfa) stejně zablokoval a 2FA by se vynutilo.
  assert.match(routes, /issueSessionToken\(user, verification\.authenticationInfo\.userVerified === true\)/);
  assert.ok(!routes.includes('generateToken(user, false)'));
});

test('heslo a Google/Microsoft dvoufázové ověření dál vyžadují', () => {
  const authService = readFileSync('src/services/authService.ts', 'utf8');
  assert.equal((authService.match(/issueMfaToken\(user\.id\)/g) || []).length, 2);
  const authRoutes = readFileSync('src/routes/authRoutes.ts', 'utf8');
  assert.equal((authRoutes.match(/issueMfaToken\(user\.id\)/g) || []).length, 2);
  assert.ok(!authRoutes.includes('generateToken(user, true)'));
});

test('texty v UI, manuálu a changelogu říkají pravdu o otisku bez kódu', () => {
  const login = readFileSync('src/components/public/LoginPage.tsx', 'utf8');
  assert.match(login, /Přihlásit se otiskem prstu \(Passkey\)/);
  assert.match(login, /kód z ověřovací aplikace po něm portál znovu nevyžaduje/);

  const tab = readFileSync('src/components/private/profile/PasskeysTab.tsx', 'utf8');
  assert.match(tab, /samo splňuje dvoufázové ověření/);
  assert.match(tab, /heslem nebo přes Google\/Microsoft se kód dál vyžaduje/);

  const article = USER_MANUAL_SECTIONS.flatMap((s) => s.articles)
    .find((a) => a.id === 'passkey-otisk');
  assert.ok(article, 'manuál má položku přihlášení otiskem');
  assert.match(article.summary, /bez kódu z ověřovací aplikace/);
  assert.match(article.keywords, /otisk/);

  const changelog = readFileSync('src/config/changelog.ts', 'utf8');
  assert.match(changelog, /po otisku portál znovu nevyžaduje kód/);
});
