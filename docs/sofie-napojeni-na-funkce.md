# Napojení Sofie na funkce portálu

Audit 19. 12. 2026. Profil Sofie (`sofie@tatovacesta.cz`) je
SUPER_ADMIN, ale její dosavadní token `sofie-chat-vault` má jen
`chat:read`, `chat:answer`, `vault:write`. Druhý super admin proto
zatím není: k ostatním oblastem se token nedostane, i když kód
agentního API je umí.

## Co je napojené v kódu

- Obsah: stránky, články a CMS kolekce (kategorie, FAQ, wiki, studie,
  právní průvodci, videa, kvízy, memento, novinky, texty, navigace,
  média, šablony) — `content:read/write`.
- Uživatelé a role (bez udělení SUPER_ADMIN/OWNER) — `users:read/write`.
- Fórum, tikety, nastavení (tajemství redigovaná), audity, QA,
  release gate, fronta chatu a zápis do trezoru.
- Nově: přehled, detailní statistiky, partneři/sponzoři, moduly,
  témata, AI provideři/modely, compliance koncepty (ne publikace),
  registr subjektů a moderace, dobrovolníci (minimalizované údaje),
  projektové úkoly a stav infrastruktury bez hodnot tajemství.
- Katalog pravdy: `GET /api/agent/capabilities` vrátí pro každou
  oblast administrace scopes, endpointy, `connected` a
  `missingScopes` podle skutečného tokenu.

## Plný rozsah tokenu Sofie

Všechny scopes z `AGENT_SCOPES` (viz `SOFIE_FULL_SCOPES`
v `src/services/agentPortalCapabilities.ts`). Nový token vydává
člověk jako SUPER_ADMIN session, hodnota jde jen do trezoru majitele
a Secure Vaultu konektoru, nikdy do chatu. Starý token po ověření
nového zneplatnit. Ověření: `GET /api/agent/me` a
`GET /api/agent/capabilities` musí ukázat `missingScopes: []`.

## Hranice jen pro člověka

Čtení trezoru (jen majitel), hesla/2FA/passkeys, udělení
SUPER_ADMIN/OWNER, smazání účtu, reset hesla, publikace právních
dokumentů, hromadný přístup k osobním spisům a CoParentu, GDPR
export/výmaz, schránky s heslem, DNS zápisy, GitHub push a zásahy
do serveru/deploy. Agentní token tyto cesty nemá a katalog je
pravdivě označuje jako `humanOnly`.
