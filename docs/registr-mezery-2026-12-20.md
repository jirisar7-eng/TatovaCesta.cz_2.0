# Registr — mezery znalci, mediátoři, PMS, vedoucí OSPOD, předsedové soudů

Stav k 20. 12. 2026 (noční směna). Nic nenasazeno. Počty jsou spočítané
z dat v repu, ne odhadnuté. Gemini rešerše proběhla a každé tvrzení
bylo ověřené proti oficiálnímu zdroji; chyby Gemini jsou opravené níže.

## Pravdivé počty v datech

| Kategorie | V registru | Úplnost |
|---|---|---|
| Advokáti rodinné právo (ČAK) | 1 318 | z oficiálního vyhledávače |
| Poradny (MPSV) | 380 | registr MPSV |
| SAS pro rodiny | 467 | registr MPSV |
| PPP/SPC | 355 | rejstřík MŠMT |
| Dětské domovy | 195 | rejstřík MŠMT |
| Azylové domy | 133 | registr MPSV |
| Krizová centra | 117 | registr MPSV |
| Střediska výchovné péče | 99 | rejstřík MŠMT |
| Státní zastupitelství | 86 + opravy | verejnazaloba.cz |
| Intervenční centra | 55 | registr MPSV |
| OSPOD | 227 subjektů, vedoucí u 50 | NOT_VERIFIED úplnost vedoucích |
| Soudy | 109 subjektů, předseda u 8 | NOT_VERIFIED úplnost předsedů |
| Znalci | 11 ověřených ručně, `znalci.json` prázdný | NOT_VERIFIED úplnost |
| Zapsaní mediátoři | 0 (nový typ MEDIATOR) | NOT_VERIFIED, seznam se nepodařilo strojově získat |
| PMS střediska | 0 (typ PROBACNI_STREDISKO existuje, jen ředitelství jako STATNI_INSTITUCE) | NOT_VERIFIED |

Pracovníků v průchodu registrem: 1 662, v opravách OSPOD 54 a soudy 8.

## Co se 20. 12. 2026 změnilo

- Předsedové krajských soudů doplnění z oficiálních rozvrhů práce MSp:
  Hradec Králové (JUDr. Vladimír Lanžhotský, Ph.D., rozvrh platný
  k 1. 12. 2025), Plzeň (JUDr. Věra Oravcová, Ph.D., rozvrh 2026,
  dodatek účinný od 1. 8. 2026), Brno (JUDr. Milan Čečotka, rozvrh
  2026 po změně od 7. 10. 2026). Předsedů je nově 8 ze 109 soudů.
- Nový typ subjektu MEDIATOR (enum, konfigurace, migrace) — zapsaný
  mediátor už se neschovává pod „Poradny & Mediátoři“. Záznamy zatím
  žádné, dokud nebudou ověřené ze seznamu MSp.

## Oficiální zdroje a proč nejsou data

- Znalci: seznam MSp na seznat.justice.cz (zákon č. 254/2019 Sb.).
  Je to JS aplikace bez veřejného API/exportu; textový fetch vrací
  prázdnou stránku. Úplný seznam se z CLI získat nepodařilo —
  zůstává 11 ručně ověřených znalců, úplnost NOT_VERIFIED.
- Mediátoři: seznam MSp podle zákona č. 202/2012 Sb., portál
  mediace.justice.cz potvrzuje, že seznam vede ministerstvo.
  Strojový export veřejně zdokumentovaný není; záznamy se
  nevymýšlejí.
- PMS: pmscr.cz vracelo 20. 12. 2026 HTTP 500 (stejně jako
  19. 12.). Starý seznam 74 středisek ze smluvního registru
  (smlouvy.gov.cz, cca 2018) není aktuální důkaz, proto se
  jako VERIFIED nepoužívá.
- Vedoucí OSPOD: jednotný centrální seznam neexistuje, vedoucí
  zveřejňují jednotlivé obce. Doplňování je ruční po obcích;
  50 z 227.
- Předsedové soudů: jednotný seznam neexistuje, autorita je
  rozvrh práce každého soudu (msp.gov.cz / justice.cz).
  Doplňování po soudech; 8 ze 109.

## Opravy Gemini rešerše

- Gemini uvedla domény seznamznalcu.justice.cz a
  seznammediatoru.justice.cz — oficiálně ověřené nejsou;
  správně seznat.justice.cz a mediace.justice.cz.
- Gemini uvedla cca 388 obcí s rozšířenou působností — nesedí
  s datasetem 227 OSPOD; počet vedoucích se od něj neodvozuje.
- Počty znalců (4 500–5 000) a mediátorů (400–500) od Gemini
  jsou NOT_VERIFIED a v registru se neuvádějí.
- 74 středisek PMS od Gemini odpovídá starému seznamu, ne
  aktuálnímu ověření.

## Další krok

Strojové získání seznamu znalců a mediátorů vyžaduje prohlížeč
(JS aplikace MSp) nebo oficiální export; PMS až po obnovení
pmscr.cz. Do té doby kategorie pravdivě ukazují jen ověřené
záznamy a úplnost NOT_VERIFIED.
