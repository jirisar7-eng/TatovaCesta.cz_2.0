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
   vytvoření i u čekajících pozvánek v přehledu a Nastavení (monospace,
   kopírovatelný) — vidí ho jen rodič v prostoru (ne mediátor/advokát).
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
strukturované žádosti, export záznamů). Backend jim odmítne (403):
pozvánky a jejich správu vč. seznamu čekajících s kódem, správu členů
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
- `GET /api/coparent/invite/pending?spaceId=` — čekající pozvánky včetně kódu (jen člen prostoru)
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
