# Napojení Táta má právo na Synthesis Control

Stav: příprava, výchozí vypnuto. Nic z tohoto dokumentu neznamená,
že je projekt v Controlu založený, aktivovaný nebo že proběhlo
živé volání — to je `NOT_VERIFIED`, dokud to neověří nasazení
s klíčem vytvořeným v Controlu.

## Identity (nikdy se nemíchají)

- **Synthesis API klíč projektu** (`SYNTHESIS_API_KEY`) —
  server-to-server identita projektu/prostředí. Patří jen do
  serverového prostředí, posílá se jako `Bearer` výhradně na
  ověřenou https adresu Controlu.
- **Licenční klíč instalace** (`SYNTHESIS_LICENCE_KEY`) —
  samostatná identita; tento klient jeho hodnotu nikam neposílá.
- **Admin účet člověka / RBAC** — přihlášení do administrace,
  s API klíčem nesouvisí.

## Zapnutí (ruční kroky správce)

1. Neomezený administrátor založí v Controlu projekt
   `tata-ma-pravo` ve stavu **prepared** (skrytá karta,
   přepínače vypnuté). Podklad: `GET /api/admin/control/registration`
   v administraci portálu (manifest + stav napojení bez klíčů).
2. V Controlu vytvoří Synthesis API klíč projektu se scopes
   `heartbeat` a `features:read`.
3. Do serverového prostředí portálu nastaví
   `SYNTHESIS_CONTROL_ENABLED=true`, `SYNTHESIS_CONTROL_URL`
   (https adresa Controlu), `SYNTHESIS_API_KEY` a případně
   `PUBLIC_BASE_URL` (https adresa portálu pro health/version URL).
4. Aktivaci projektu v Controlu provede výslovně neomezený
   administrátor. API klíč ani heartbeat projekt sám neaktivují
   a viditelnost karty není aktivace funkcí.

Bez kroku 3 se nic nevolá (fail-closed): přepínače z Controlu
jsou prázdné, heartbeat ani hlášení auditů se neposílají a
rozcestník používá statický katalog.

## Endpointy

Portál vystavuje:

- `GET /api/health` — veřejný stav a verze (bez detailů prostředí).
- `GET /api/version` — `{ project, version, status }` pro
  rozcestník a stránku stavu služeb v Controlu.
- `GET /api/admin/control/registration` — registrační manifest
  a stav napojení (jen ADMIN, bez hodnot klíčů).
- `POST /api/admin/control/audit-report` — ruční hlášení stavu
  auditů/release gate (jen ADMIN). Bez nastaveného Controlu
  vrací 503 a pravdivě „neodesláno“.

Portál volá Control (kontrakt Control 1.20.22):

- `POST /v1/project/heartbeat` — verze + whitelist schopností
  (`features, content, media, menu, support, stats`), každých
  5 minut, jen když je Control zapnutý.
- `GET /v1/project/features` — přepínače funkcí; bere se jen
  doslovné `true`, jinak fail-closed.
- `GET /v1/public/projects?lang=cs` — veřejný rozcestník,
  bez API klíče. Aktivní karta smí doplnit název, popis a https
  adresu; karta „připravujeme“ nikdy neznamená „běží“.

## Hlášení auditů — NOT_VERIFIED na straně Controlu

`POST /v1/project/audit-status` Control 1.20.22 zatím nemá
(chybí i scope, navržený `audit:write`). Klient je proto
připravený, ale volá se jen ručně z administrace, nikdy
automaticky, a úspěch hlásí jen při 2xx odpovědi. Payload nese
jen agregáty (počty P0–P3, verdikt release gate, stavy pilířů,
kódy blokátorů, stavy evidence) — žádné texty nálezů, osobní
údaje ani tajemství. Dokud Control endpoint a scope nepřidá,
zůstává doručení hlášení `NOT_VERIFIED`.

## Verze 2.0.2 a status

Od verze **2.0.2** (číslování jako ostatní projekty Synthesis:
hlavní.minor.patch, patch za každé vydání) portál vystavuje
`/version.json` stejně jako ostatní projekty a veřejné
`/api/health` + `/api/version` smí z prohlížeče načíst
`status.tatovacesta.cz` a `control.tatovacesta.cz`
(CORS jen pro tyto dva originy, bez cookies). Status dál může
číst i přes vlastní proxy `/check/web`. Jedna verze je
v `package.json`, `src/config/appVersion.ts` i
`public/version.json` — hlídá
`tests/verze-2-0-2-status-control.test.ts`.
