# Propojení Rodinný kalendář a rituály ↔ osobní složka Táta má právo

Stav k 19. 12. 2026: propojení je hotové ze strany portálu Táta má právo.
Projekt Rodinný kalendář a rituály je dál „Připravujeme“ (vrstva 0.3.0
lokálně, nic nasazené), proto výměna probíhá souborem, ne přímým API
mezi servery. Jakmile Rodinný kalendář poběží pod společným účtem
Synthesis ID, stejný formát použije přímé API.

## Kde to uživatel najde

Můj případ → záložka **Kalendář péče** → panel **Rodinný kalendář a rituály**.

## Export ze spisu do Rodinného kalendáře

Uživatel (jen majitel spisu) zvolí rozsah sdílení, výchozí je nejužší:

| Rozsah | Co se přenese |
|---|---|
| `handovers` | Jen předávání dětí |
| `family` | Předávání, škola, lékař, rodinné rituály a ostatní |
| `all` | Navíc soud, OSPOD, komunikace, otevřené lhůty a úkoly — jen obecný název („Důležitý termín“, „Termín lhůty“, „Úkol s termínem“), bez místa |

Nikdy se nepřenáší: popis události, spisová značka, soud, účastníci,
jména ani údaje dětí, dokumenty, důkazy, poznámky.

Endpointy (přihlášený majitel spisu):

- `GET /api/cases/:caseId/family-calendar?scope=handovers|family|all`
  → JSON feed `synthesis-family-calendar/1`
- `GET /api/cases/:caseId/family-calendar.ics?scope=...`
  → iCalendar (RFC 5545) pro Rodinný kalendář i běžné kalendářové aplikace

Položka feedu: `externalId` (`tata-event-<id>` / `tata-deadline-<id>` /
`tata-task-<id>`), `kind`, `category`, `title`, `startsAt`, `endsAt?`,
`location?`. Opakovaný export má stejná `externalId`, takže Rodinný
kalendář aktualizuje, neduplikuje.

## Import z Rodinného kalendáře do spisu

`POST /api/cases/:caseId/family-calendar/import` (jen majitel spisu):

- JSON feed ve stejném schématu, nebo pole položek, nebo
- `{ "content": "<text .ics>" }` — iCalendar export Rodinného kalendáře.

Položky se uloží jako události kalendáře spisu (`sourceType:
FAMILY_CALENDAR`, rituály mají kategorii `RITUAL`). Duplicity se
poznají podle `externalId` uloženého v `attachments.familyCalendar`
a přeskočí se. Limit 500 položek, soubor max. 1 MB.

## Audit a soukromí

Export i import se zapisují do auditu jen s rozsahem a počty položek,
nikdy s názvy termínů. Ani administrátor nemůže exportovat ani
importovat cizí spis — propojení smí zapnout jen jeho majitel.
