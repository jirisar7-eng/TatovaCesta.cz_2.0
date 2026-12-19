# Trezor tajemství majitele

Zabezpečená složka tajemství v portálu Táta má právo (19. 12. 2026).
Určená výhradně účtu Jiřího; Sofie do ní tajemství ukládá, nikdy je nečte.

## Role SUPER_ADMIN_OWNER (majitel)

- Nová role nad `SUPER_ADMIN` (hierarchie 7), migrace ji přidá do enumu
  `UserRoleType` a povýší jediný účet `sarji@seznam.cz`.
- Roli nelze udělit přes API, administraci ani agentní token
  (`updateUserRole`, `isValidRole` ji odmítají). Účet majitele nemůže
  upravovat nikdo jiný než majitel.
- Pro trezor nestačí samotná role: server vyžaduje současně roli
  `SUPER_ADMIN_OWNER`, e-mail majitele (`OWNER_ACCOUNT_EMAIL`, výchozí
  `sarji@seznam.cz`), aktivní účet a dvoufázové ověření (2FA) jako u
  ostatních admin rolí.

## Šifrování

- Hodnoty se ukládají výhradně šifrované AES-256-GCM, náhodné IV pro
  každý záznam, AAD váže šifrotext na vlastníka a záznam.
- Klíč `SECRET_VAULT_KEY` (32 bajtů, base64 nebo hex) žije jen v
  serverovém prostředí, nikdy v kódu, Gitu ani DB. Bez klíče je trezor
  uzavřený (fail-closed, 503), plaintext se nikdy neukládá.
- Ztráta klíče znamená ztrátu obsahu trezoru. Klíč zálohovat mimo server.

## Přístup

| Cesta | Kdo | Co smí |
|---|---|---|
| `GET /api/admin/secret-vault` | majitel (session + 2FA) | seznam bez hodnot |
| `POST /api/admin/secret-vault` | majitel | přidat záznam |
| `POST /api/admin/secret-vault/:id/reveal` | majitel | odhalit hodnotu |
| `DELETE /api/admin/secret-vault/:id` | majitel | tvrdé smazání včetně šifrotextu |
| `POST /api/agent/vault/deposit` | agentní token Sofie, scope `vault:write`, role SUPER_ADMIN+ | jen zapsat, nikdy číst/listovat/mazat |

Vlastník záznamu se určuje na serveru (účet majitele), vkladatel ho
nemůže zvolit ani přesměrovat. Odpovědi mají `Cache-Control: no-store`,
endpointy jsou rate-limitované.

## Audit

Každý vklad, výpis, odhalení, smazání i odepřený pokus se zapisuje do
`AuditLog` (modul `SECRET_VAULT`) s aktérem a IP. Audit nikdy neobsahuje
hodnotu tajemství, jen id a popisek záznamu.

## Nasazení (čeká na schválení Jiřího)

1. Nastavit `SECRET_VAULT_KEY` v serverovém `.env` (vygenerovat 32
   náhodných bajtů, base64) a zálohovat mimo server.
2. `prisma migrate deploy` (dvě migrace: role + tabulka, povýšení účtu).
3. Jiří si aktivuje 2FA, pokud ji ještě nemá (role ji vyžaduje).
4. Sofii vydat agentní token se scope `vault:write` pro ukládání.
5. Obrazovka: administrace → Trezor tajemství (`/administrace/trezor`),
   viditelná jen majiteli.

## Trezor jako zdroj konfigurace backendu (19. 12. 2026)

Pokyn Jiřího: „Ukladej všechny klíče a tajemství do trezoru.“

- Katalog očekávaných tajemství: `src/services/secretCatalog.ts`
  (alias = popisek záznamu i název proměnné prostředí). Administrace
  trezoru ukazuje podle aliasů nastaveno/chybí, zdroj (trezor/.env),
  účel, poslední použití backendem a poslední ověření — nikdy hodnoty.
  Chybějící se doplní formulářem s předvyplněným aliasem.
- Backend čte hodnoty vnitřně (`vaultConfigService`): pořadí trezor >
  .env fallback. Při startu a každých 5 minut se hodnoty propíšou do
  `process.env`, takže i kód čtoucí jen .env (AI poskytovatelé,
  e-Sbírka, OAuth, GitHub, webhook…) dostane hodnotu z trezoru.
  Moduly čtoucí env už při importu potřebují restart serveru.
  Mapy.cz a SMTP heslo se čtou z trezoru přímo při použití.
- Žádné API hodnotu nevydává; Sofie (agentní token `vault:write`)
  dál jen zapisuje a nikdy nečte. Do logů/auditu jdou jen aliasy.
- Přesun z .env do trezoru běží uvnitř serveru
  (`POST /api/admin/secret-vault/migrate-env`), hodnota se nevypíše.
- **Bootstrap minimum v .env** (bez něj trezor/DB nejde otevřít):
  `SECRET_VAULT_KEY`, `DATABASE_URL`, `JWT_SECRET`; dále podle
  nasazení `TOTP_ENCRYPTION_KEY` a `POSTGRES_PASSWORD`. Tyto se do
  trezoru jako konfigurace nepřesouvají.
- Agentní tokeny a hesla uživatelů jsou v DB jen jako hash — hodnotu
  nelze zpětně získat a backend ji jako konfiguraci nečte. Zálohu
  vydaného tokenu si majitel může uložit do trezoru ručně.
- Migrace `20261219_trezor_alias_a_pouziti` přidává `alias`,
  `lastUsedAt`, `lastVerifiedAt` (jen metadata).

## Mapy.cz

- Klíč Jiřího patří do trezoru jako `MAPY_API_KEY`; na serveru zatím
  chybí, takže živé ověření se serverovým klíčem je NOT_VERIFIED
  (hlavní agent ověřil API zvenku 19. 12. 2026: geokódování uliční
  adresy funguje, dotaz jen na název instituce vrací prázdný seznam).
- Umí geokódování adres, reverzní geokódování (kontrola souřadnic
  registru) a našeptávač míst/úřadů; cache 24 h / 1 h šetří kvótu,
  timeout 8 s. Bez klíče pravdivě „nenastaveno“ a fallback
  OpenStreetMap/Nominatim. Stav a počty volání v administraci
  Státní data & API Hub → Externí právní zdroje.

## Otevření trezoru vyžaduje otisk prstu (19. 12. 2026)

- Seznam, odhalení hodnoty, přidání, smazání, katalog, přesun z .env
  i obnova konfigurace vyžadují čerstvé step-up ověření: passkey
  s `userVerification: required` (otisk/obličej/PIN zařízení) nad
  rámec přihlášení a 2FA. Platnost 5 minut, jen pro trezor (cookie
  s cestou `/api/admin/secret-vault`), vázané na účet a zařízení.
  Stav je v paměti serveru; restart trezor znovu zamkne.
- Passkey per zařízení: registrace v profilu → Zabezpečení, zvlášť
  telefon i tablet, název podle zařízení, seznam s typem zařízení,
  synchronizací a posledním použitím, odebrání tamtéž. Synchronizované
  passkeys (Google Password Manager) fungují, pokud je platforma
  přenese — server pozná `credentialDeviceType`/`credentialBackedUp`.
  Registrace passkey majitele vyžaduje nejdřív 2FA.
- Bez registrovaného passkey trezor hodnoty neukáže a pravdivě nabídne
  registraci po 2FA. Nouzová cesta při ztrátě zařízení: heslo + TOTP
  kód (nebo záložní kód, který se spotřebuje). Nikdy obejití bez
  ověření. Sofie trezor dál nečte; agentní vklad step-up nevyžaduje,
  protože je jednosměrný zápis bez čtení.
- Audit: `SECRET_VAULT_STEP_UP_OK/FAILED/REQUIRED/LOCK` s časem,
  zařízením a IP, bez hodnot. Step-up endpointy mají přísnější rate
  limit (10 / 15 minut).
- Registrace na tabletu pro Jiřího: 1) na tabletu otevřít portál a
  přihlásit se, projít 2FA; 2) Profil → Zabezpečení → Passkeys;
  3) název „Tablet“ → Přidat Passkey; 4) potvrdit otiskem/PINem
  tabletu; 5) v administraci Trezor → Odemknout otiskem prstu.
  Test na telefonu/tabletu zatím NOT_VERIFIED (nenasazeno).
