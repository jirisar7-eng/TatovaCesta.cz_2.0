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

## Co zbývá před zapnutím (brány Jiřího)

1. Schválit a nasadit balík včetně migrace.
2. Vydat agentní token profilu Sofie jen se scopes chat:read/chat:answer
   a uložit ho přes Secure Vault do nového konektoru `tata-ma-pravo-chat`
   (helper podle vzoru Synthesis Control; token nikdy do chatu/gitu).
3. Přepnout chatovací okno z deterministických odpovědí na frontu
   (stav čekání + polling) — samostatná změna UI po schválení.
4. Rozhodnout kadenci kontroly fronty (cron) a text o čekací době.
5. Úklid retence (mazání obsahu po 7 dnech) zapojit do údržby.
