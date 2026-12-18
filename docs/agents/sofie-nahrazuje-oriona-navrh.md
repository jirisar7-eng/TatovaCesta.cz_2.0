# Návrh: Sofie nahrazuje Oriona

Stav: NÁVRH (směna P0, kolo 2, 18. 12. 2026). Nic z tohoto dokumentu
se nezapíná v produkci bez výslovného schválení Jiřího konkrétní verze.
Dokument jen popisuje cestu a brány.

## Cíl

Jedna agentní identita pro správu portálu: profil **Sofie** (SUPER_ADMIN)
+ vlastní agentní token se scopes. Efektivní oprávnění = průnik scopes
tokenu a RBAC role, server vynucuje, každá akce (i odepřená) se audituje
na konkrétního člověka. Admin nemusí otevírat administraci; ta zůstává
záložní/čtecí rozhraní a zdroj pravdy pro RBAC a audit.

## Co už existuje (ověřeno v kódu této větve)

- Profil Sofie: `ensureSofieProfile()` v `src/services/seedAdmin.ts`,
  volaný ze seed služby. Heslo jen z env `SOFIE_ADMIN_PASSWORD`
  (volitelně `SOFIE_ADMIN_EMAIL`), bez env se profil nezakládá,
  existující se nepřepisuje, jen se srovná role na SUPER_ADMIN a ACTIVE.
- UI přejmenování Orion → Sofie proběhlo dřív (vlna R/1), ale interní
  identifikátory (`agent-orion-qa-v1`, `AGENT_ORION_IDENTITY`, trasy
  `/api/admin/orion`, `/api/orion`) dál existují.
- Agentní API `src/routes/agentApiRoutes.ts` (montované na `/api`):
  stránky, články (čtení/vytvoření konceptu/úprava/smazání), moderace
  fóra (vlákna i příspěvky), tikety (seznam/detail/odpověď/interní
  poznámka/priorita/přiřazení/stav), nastavení (čtení s redakcí
  tajemství, zápis jen SUPER_ADMIN), uživatelé (čtení, změna role
  s guardy). Scopes a matice rolí: `src/services/agentTokenService.ts`
  (`AGENT_SCOPE_ROLES`, výchozí zákaz).
- Tokeny: vytváří a ruší jen SUPER_ADMIN session
  (`POST/DELETE /api/admin/agent-tokens`), v DB je jen SHA-256 hash,
  platnost 1–365 dní, zrušení i vytvoření se audituje. Token nikdy
  není sdílený mezi lidmi; dobrovolník má vlastní token vázaný na
  svůj účet a roli.
- Audity/QA/release gate pro agenta (18. 12. 2026, lokálně): scopes
  `audits:read`/`qa:read` (SYSTEM_ADMIN/ADMIN/SUPER_ADMIN) a
  `audits:write`/`qa:write` (jen ADMIN/SUPER_ADMIN) v průniku s rolí.
  Čtení: `GET /api/agent/audits` (+`/stats`, `/findings`,
  `/release-gate`, `/logs`, `/:id`), `GET /api/agent/qa/dashboard`
  (+`/runs`, `/runs/compare`, `/registry`). Zápis jen
  `POST /api/agent/audits/sync`, `POST /api/agent/qa/discover`,
  `POST /api/agent/qa/run`, vždy auditovaný na člověka. Release gate
  bez evidence z query (fail-closed UNKNOWN), auditní dokumenty bez
  sdílecích tokenů (`shares`/`rawToken` se nevracejí), logy bez IP.
  Vydání tokenu fail-closed: aktivní vlastník, scope jen v rámci jeho
  role, jedno aktivní jméno tokenu na člověka. `/api/agent/me` vrací
  i `effectiveScopes` (průnik). Živý server/DB NOT_VERIFIED.
- Guardy proti převzetí přes token: vlastní roli, udělení SUPER_ADMIN
  ani úpravu SUPER_ADMIN účtu přes agentní API nelze; to patří do
  session administrace s MFA. Dobrovolník vidí jen tikety bez řešitele
  a svoje a přiřadit smí jen sobě.

## Co Orion dnes dělá a čím se nahradí

| Orion dnes | Náhrada |
|---|---|
| `POST /api/admin/orion/run` (analýza, trace, doporučení) | Sofie přes Muse + agentní API čtení; analýza mimo server, výstup jako návrh, ne přímá mutace |
| Approval workflow (`x-orion-approval-id`, payload/binding hash) | Schvalovací brána Jiřího v chatu + audit log; pro citlivé akce dál session administrace |
| Trace center UI (`OrionTraceCenterPage`) | Audit log administrace (akce `AGENT_*`, modul `AGENT_TOKEN`) |
| `POST /api/orion` (globální chat, `ai.chat`) | Kontextová nabídka pomoci Sofie na webu (samostatný návrh, ne součást tohoto kroku) |
| Control plane katalog schopností | Scopes agentního API + RBAC matice jako jeden zdroj pravdy |

## Postup (každý krok = samostatná brána Jiřího)

1. **Lokálně (hotovo v této větvi):** agentní API, RBAC matice,
   negativní testy, tento návrh. Nic nasazené.
2. **Nasazení kódu** společnou vlnou po schválení verze; Orion trasy
   zatím zůstávají, jen se nepoužívají pro nové akce.
3. **Založení profilu Sofie v produkci:** Jiří nastaví
   `SOFIE_ADMIN_PASSWORD` v serverovém prostředí (nikdy do chatu,
   Gitu ani Notionu), seed profil vytvoří/srovná. Ověřit přihlášení
   a MFA pro SUPER_ADMIN.
4. **Vydání tokenu Sofii:** SUPER_ADMIN session vytvoří token s co
   nejužšími scopes pro daný úkol (ne „všechno navždy"), platnost
   podle potřeby. Token se předá jen do zabezpečeného úložiště
   Muse, nikdy do chatu ani souborů v repu.
5. **Pilot:** čtecí akce (články, tikety, nastavení) + jeden zápis
   konceptu článku; ověřit audit záznamy na profil Sofie a odepření
   mimo scopes.
6. **Vypnutí Oriona:** po pilotu odebrat Orion trasy z `server.ts`,
   UI trace center přesměrovat na audit, interní identifikátory
   přejmenovat v samostatném commitu. Historické audit záznamy
   Oriona se nemažou.
7. **Dobrovolníci:** stejný model per člověk — vlastní účet, role
   podle RBAC, vlastní token s úzkými scopes, audit na člověka.
   Nikdy sdílený token Sofie.

## Rizika a pojistky

- Ukradený token SUPER_ADMIN = široký přístup. Pojistky: úzké scopes,
  krátká platnost, hash v DB, okamžité zrušení, guardy na role,
  audit i odepřených pokusů, tajemství nastavení se nevracejí.
- Token obchází session MFA. Proto citlivé operace (SUPER_ADMIN role,
  správa tokenů) zůstávají jen v session administraci.
- Seed profilu nesmí přepsat heslo existujícího účtu — současné
  chování to nedělá, jen srovnává roli/status; při nasazení ověřit.
- Rollback: zrušit token Sofie (okamžitě účinné), profil deaktivovat
  (status ≠ ACTIVE token zneplatní), Orion trasy do kroku 6 zůstávají.

## Otevřené otázky pro Jiřího

- Má mít Sofie trvale všechny scopes, nebo se token vydává per úkol?
  Doporučení: per úkol / časově omezený, čtecí základ + zápis dle potřeby.
- Globální chat `/api/orion` vypnout hned s Orionem, nebo až s
  kontextovou nabídkou pomoci na webu?
- Trace center UI smazat, nebo přejmenovat na audit Sofie?
