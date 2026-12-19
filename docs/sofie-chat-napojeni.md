# Napojení Sofie (Muse) na chat Táta má právo — návrh 19. 12. 2026

## Pravda na začátku

Sofie/Muse **není synchronní API**, které by web mohl zavolat a hned
dostat odpověď. Neexistuje endpoint „zeptej se Sofie“. Reálné možnosti:

| Varianta | Kdo odpovídá | Rychlost | Verdikt |
|---|---|---|---|
| A. Fronta dotazů + konektor (tento návrh) | **Sofie** | minuty, jen když Sofie běží / plánovaná kontrola fronty | jediná cesta, kde odpovídá opravdu Sofie |
| B. AI provider API (Gemini apod.) v AI Control Center | jiný model, ne Sofie | sekundy | nesmí se vydávat za Sofii; možné jen jako „AI asistent“ |
| C. Předem napsané odpovědi | nikdo | okamžitě | současný stav, pravdivě označený jako informace z portálu |

## Varianta A — jak to funguje

1. Návštěvník pošle dotaz v chatovacím okně → `POST /api/sofie-chat/questions`
   → dotaz se zařadí do fronty (stav QUEUED), návštěvník dostane id +
   jednorázový poll token a vidí pravdivý stav „Dotaz čeká na Sofii“.
2. Sofie přes vlastní konektor (stejný vzor jako Synthesis Control:
   credential v Secure Vaultu, helper posílá jen na registrovaný host)
   s agentním tokenem profilu Sofie vyzvedne frontu:
   `GET /api/agent/chat-queue` (scope `chat:read`),
   `POST /api/agent/chat-queue/:id/claim` (scope `chat:answer`, lease 15 min),
   `POST /api/agent/chat-queue/:id/answer`.
3. Návštěvník si odpověď vyzvedne `GET /api/sofie-chat/questions/:id`
   s hlavičkou `X-Poll-Token`; chatovací okno se dotazuje opakovaně,
   dokud není ANSWERED.
4. Kontrola fronty Sofií: ručně při práci, nebo plánovaně (cron v Muse,
   např. každých 15–30 min). Bez běžící Sofie dotaz čeká — UI to musí
   říkat pravdivě, včetně odhadu jen tehdy, když je známý.

## Bezpečnost

- Agentní token patří profilu Sofie (SUPER_ADMIN), scopes jen
  `chat:read` + `chat:answer`; server vynucuje průnik scopes a RBAC role,
  dobrovolník se k frontě nedostane. Token jen jako hash v DB, expirace,
  okamžitá revokace, audit na konkrétního člověka **bez obsahu dotazu**.
- Dotaz návštěvníka může obsahovat osobní údaje: ukládá se jen text dotazu
  a cesta stránky, retence 7 dní, pak smazat obsah. V UI upozornění
  „nepište rodná čísla ani údaje o dětech“.
- Poll token jen jako hash; bez něj odpověď nikdo nepřečte.
- Rate limit veřejného zařazení 10/hod/IP; délka dotazu max 2000 znaků.
- Prompt injection: text dotazu je data, ne pokyn. Sofie z něj nesmí
  vykonávat akce na webu; odpověď je jen text. Citlivé žádosti odmítne
  pravdivě s cestou k přihlášení/kontaktu.
- Odpověď označená jako odpověď Sofie + „nejde o právní poradenství“.

## Co je připravené lokálně (19. 12. 2026, nic nenasazené)

- Model `SofieChatQuestion` + migrace `20261219_sofie_chat_queue`.
- Scopes `chat:read`/`chat:answer` v `agentTokenService` (jen ADMIN/SUPER_ADMIN).
- Služba `src/services/sofieChatQueue.ts`, routy
  `src/routes/sofieChatQueueRoutes.ts` namontované v `server.ts`.
- Test `tests/sofie-chat-fronta.test.ts`.
- Chatovací okno přepnuté na frontu (19. 12. 2026, lokálně): zařazení
  dotazu, polling odpovědi s poll tokenem (první kontrola po 10 s, pak
  každých 20 s, při chybách spojení backoff do 120 s), pravdivé stavy
  čeká/zpracovává/odpověď/vypršel/chyba, čekající dotazy přežijí obnovení
  stránky (sessionStorage). Deterministické odpovědi z okna odstraněné;
  uvítání a stavové hlášky označené jako informace z portálu, odpověď
  jako odpověď Sofie. Text o čekání: „Odpověď obvykle během minut až
  desítek minut, ne okamžitě. Když Sofie právě neběží, dotaz počká ve
  frontě.“ + upozornění nepsat citlivé osobní údaje.
- Retence zapojená (19. 12. 2026, lokálně): sweep maže obsah dotazu
  i odpovědi po 7 dnech (zůstane prázdný záznam EXPIRED), běží serverově
  při zařazení/výpisu fronty/claimu, throttlovaně nejvýš 1×/hod/proces,
  bez nového cronu na VPS a bez obsahu v auditu.

## Co zbývá před zapnutím (brány Jiřího)

1. Schválit a nasadit balík včetně migrace (konkrétní commit).
2. Vydat agentní token profilu Sofie jen se scopes chat:read/chat:answer
   a uložit ho přes Secure Vault do nového konektoru `tata-ma-pravo-chat`
   (helper podle vzoru Synthesis Control; token nikdy do chatu/gitu).
3. Rozhodnout kadenci kontroly fronty. Návrh: Sofie kontroluje frontu
   každých 15 minut mezi 7:00 a 23:00 (cron v Muse), v noci dotazy
   počkají do rána — UI to říká pravdivě. Při práci s Jiřím kontrola
   i ručně na požádání.

## Hybrid (19. 12. 2026, lokálně nad 600488f)

Jiří schválil spolupráci: okamžitá odpověď AI asistenta portálu přes
registr modelů (sekundy, pravdivě označená „není to Sofie“, prompt zakazuje
vydávat se za Sofii) + fronta pro Sofii na složitější dotazy. UI má přepínač
„Hned — AI portálu / Sofie osobně — fronta“, pod okamžitou odpovědí tlačítko
„Předat Sofii“ (u složitějšího dotazu doporučené). Bez schváleného modelu
v registru okamžitý režim pravdivě řekne, že AI není dostupná, a nabídne
frontu — citlivé přepínače se nezapínají. Retence fronty 7 dní sweepem.
