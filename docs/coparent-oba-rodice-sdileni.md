# CoParent — oba rodiče a sdílení obsahu

Stav k 19. 12. 2026 (lokálně, runtime na produkci NOT_VERIFIED).

## Přidání druhého rodiče

1. V přehledu CoParent Hubu je karta „Rodiče v tomto prostoru“ s tlačítkem
   **Pozvat druhého rodiče** (dřív bylo pozvání schované jen v Nastavení).
2. Pozvánka se vytváří na e-mail pozvaného s rolí (rodič/otec/matka/
   mediátor/advokát — fungují všechny). Kód platí 48 hodin a pozvanému
   se posílá e-mailem s kódem, rolí a odkazem na portál. Bez nastaveného
   SMTP na serveru se e-mail neodešle a UI to pravdivě ohlásí
   (`emailSent: false`); kód je v tom případě vidět zvoucímu hned po
   vytvoření (monospace, kopírovatelný). Později se kód znovu neukazuje:
   v databázi je jen jeho SHA-256 hash, nový kód vydá znovuposlání.
   Tlačítko **Znovu poslat / nový kód** u čekající pozvánky starý kód
   zneplatní, vydá nový, zobrazí ho a pošle e-mailem. Selhání
   e-mailu pozvánku neruší a kód se nikdy nezapisuje do audit logu.
3. Přijmout pozvánku může účet, jehož hlavní **nebo propojený
   Google/Microsoft e-mail** odpovídá e-mailu pozvánky.
4. Po přijetí se druhý rodič přepne přímo do sdíleného prostoru.
   Aktivní prostor se vybírá v pořadí: zvolený prostor → sdílený prostor
   s oběma rodiči → nejstarší vlastní. Dřív se bral libovolný první
   prostor, takže druhý rodič po přijetí často dál viděl svůj vlastní
   prázdný prostor místo sdíleného.
5. Kdo má více prostorů, přepíná je v Nastavení („Vaše prostory“).
   Čekající pozvánky jsou vidět v přehledu i Nastavení a jdou zneplatnit.
   Vlastník může člena odebrat; člen může prostor opustit. Vlastníka
   odebrat nejde.
6. Pozvat sám sebe ani stávajícího člena nejde — server to odmítne
   s vysvětlením.

## Práva rolí

Rodič/Otec/Matka (vč. vlastníka) mají plná rodičovská práva. Mediátor
a advokát/právní zástupce mají jen čtení a komunikaci (zprávy,
strukturované žádosti; export záznamů jen rodič). Backend jim odmítne (403):
pozvánky a jejich správu vč. seznamu čekajících (bez kódu), správu členů
(sami prostor opustit smí), přidávání dětí/událostí/předání/věcí/
denních záznamů/dokumentů, výdaje a dohody, rozhodování o žádostech
a výdajích, režim konfliktu a import rozsudku. Mazání dětí/dohod
endpoint nemá; kdyby vznikl, musí být jen pro rodiče.

## Sdílený obsah

Do sdíleného prostoru ukládají a v něm vidí oba rodiče (cizí uživatel
nic): děti, kalendářní události, záznamy předávání, věci dítěte, denní
záznamy, dokumenty (název + https odkaz), zprávy, výdaje, žádosti
a dohody. Každý zápis ověřuje členství prostoru, zapisuje se do audit
logu a druhému rodiči chodí systémová notifikace bez obsahu záznamu.

Deník předávání se dřív ukládal do osobních incidentů autora, takže ho
druhý rodič neviděl. Nové záznamy jdou do prostoru; starší osobní
záznamy zůstávají v deníku označené „Starší osobní záznamy (vidíte jen
vy)“.

## API

- `GET /api/coparent/spaces` — prostory uživatele (sdílené první)
- `GET /api/coparent/invite/pending?spaceId=` — čekající pozvánky bez kódu (jen rodič)
- `POST /api/coparent/invite/create` — vytvoření pozvánky + e-mail s kódem; odpověď nese `code` a pravdivé `emailSent`
- `POST /api/coparent/invite/revoke` — zneplatnění pozvánky
- `POST /api/coparent/members/remove` — odebrání člena / opuštění prostoru
- `POST /api/coparent/children|events|handovers|items|daily-updates|documents`
  — sdílené zápisy (vždy se `spaceId`, jen pro člena)

## Hranice

- Dokument se sdílí odkazem, soubor se do prostoru nenahrává.
- Osobní spis (Můj případ) se nesdílí; pozvánka dává přístup jen
  k obsahu tohoto prostoru.
- Ověření na produkci a na zařízení druhého rodiče zbývá po nasazení.


## Audit 01, 2. kolo (19. 12. 2026, lokálně, nenasazeno)

- Schéma: odstraněn zbytkový `@@index([code])` u `CoParentInvite` (pole už
  neexistuje, je `codeHash`) a opraven stejný překlep u modelu `Law`
  (`@@index([codeHash])` na neexistující pole zpět na `[code]`). Regresní
  test kontroluje, že každý `@@index`/`@@unique` odkazuje na existující pole.
- Expirace pozvánky je součástí atomického claimu
  (`status: PENDING, expiresAt: { gt: now }`), ne jen kontroly před ním.
- Kód pozvánky má 10 bajtů (80 bitů entropie, tvar `CP-` + 20 hex znaků),
  dřív 6 bajtů / 48 bitů.
- Ruční předání má unikátní `dedupeKey` v DB (migrace
  `20261219_coparent_predani_dedupe`), souběh dvou stejných zápisů řeší
  databáze (P2002 → 409), ne jen kontrola před zápisem.
- Export maskuje v historických auditních detailech i e-maily a částky,
  nejen kódy pozvánek. Původní záznamy v DB se nemění.

### Historické PII v audit logu — návrh pro rozhodnutí majitele

Staré záznamy `CoParentAuditLog.details` mohou obsahovat e-mail pozvaného,
jméno dítěte, název/částku výdaje a název dohody. Nové zápisy už ukládají
jen strukturovaný JSON bez obsahu. Nevratně nic nemažeme bez rozhodnutí.
Možnosti: (1) ponechat a jen maskovat v exportech (současný stav, nulové
riziko ztráty důkazní hodnoty); (2) jednorázová migrace, která detaily
starších záznamů přepíše strukturovaným tvarem po záloze tabulky a se
záznamem počtu dotčených řádků — ztrácí se původní text, záloha zůstává
mimo aplikaci; (3) ponechat s omezenou retencí a mazat po lhůtě.
Doporučení: varianta 2 po záloze DB při nasazení, rozsah nejdřív změřit
dotazem na počet řádků s e-mailem/částkou v produkci (bez vypisování hodnot).

## Audit 01, 4. kolo — provozní podmínky (19. 12. 2026, lokálně, nenasazeno)

### Rozsah osobních údajů v exportu (pravdivé vymezení)

Export záznamů prostoru je určený rodiči, který je členem prostoru, a
obsahuje osobní údaje záměrně: jména a e-maily členů (`requestedBy`,
členové), děti, zprávy, dohody, výdaje včetně částek, události a
předání. Maskování se týká jen historických detailů auditního logu
(`auditLogs.details`): staré kódy pozvánek, e-maily a částky v nich se
v exportu nahrazují maskou, původní záznam v databázi se nemění. Nelze
tvrdit plošné maskování celého exportu. Stažený soubor je potřeba
chránit jako osobní dokument; SHA-256 v exportu ověřuje jen to, že se
soubor po stažení nezměnil.

### CI jako důkazní most

`.github/workflows/ci.yml` běží na push větví `main`, `fix/**`,
`feat/**`, `audit/**` a na pull requesty. Job build: `npm ci`,
`prisma validate`, `prisma generate`, `tsc --noEmit`, `npm test`,
celý `npm run build`. Job db: PostgreSQL 16 jako service,
`prisma migrate deploy` na čistou databázi a souběžné testy
`scripts/ci-coparent-concurrency.mjs` (atomický claim pozvánky včetně
expirace, opětovné použití, unikátní `dedupeKey` předání). Bez
tajemství, jen dummy env. Výsledek běhu nad přesným commitem je důkaz
úrovně CI_VERIFIED; lokální report je jen REPORTED.

### Záloha databáze a klíče trezoru — postup a zkouška obnovy

Hodnoty se nikdy nevypisují do chatu, Notionu, Gitu ani logů; postup
pracuje jen s aliasy a kontrolními součty.

1. Záloha DB před každým nasazením s migracemi: `pg_dump` správným DB
   uživatelem do adresáře záloh na serveru, ověřit nenulovou velikost a
   SHA-256 souboru, zaznamenat datum/čas Europe/Prague a commit.
2. Zkouška obnovy: zálohu obnovit do oddělené testovací databáze
   (nikdy do produkce), spustit nad ní `prisma migrate deploy` a
   kontrolní dotazy na počty řádků klíčových tabulek; teprve pak je
   záloha považovaná za obnovitelnou.
3. Klíč trezoru (`SECRET_VAULT_KEY`) zálohovat mimo server do trezoru
   majitele; bez něj je obsah trezoru tajemství nečitelný. Zkouška:
   ověřit, že záložní kopie existuje a její kontrolní součet odpovídá
   záznamu, hodnotu nezobrazovat.
4. Stav k 19. 12. 2026: postup je zapsaný, provedení na serveru a
   zkouška obnovy jsou NOT_VERIFIED do nasazení schválené verze.
