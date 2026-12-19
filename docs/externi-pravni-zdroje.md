# Externí právní zdroje (EUR-Lex, HUDOC, datové schránky)

Balík A z 19. 12. 2026. Jen bezplatné veřejné zdroje bez klíče a bez
placených služeb (Google Places se nezapojuje). Každý konektor má
timeout, cache, pravdivý stav v administraci (Státní data & API Hub →
Externí právní zdroje) a výsledky označené jako externí zdroj s odkazem
na originál. Při selhání zdroje se vrací chyba, případně označená
zastaralá cache — žádný vymyšlený obsah.

## EUR-Lex (předpisy EU)

- Zdroj: veřejný CELLAR SPARQL endpoint Úřadu pro publikace EU
  (`publications.europa.eu/webapi/rdf/sparql`), bez klíče.
- Samotné eur-lex.europa.eu strojové dotazy odmítá (ověřeno živě
  19. 12. 2026: HTTP 202 a prázdná odpověď), proto se metadata berou
  z CELLARu a odkaz míří na originál v EUR-Lexu podle CELEX.
- Umí: klíčové předpisy rodinného práva (2019/1111 Brusel IIb,
  2201/2003, 4/2009 výživné, 1259/2010 Řím III, 2016/1103 a 2016/1104,
  650/2012 dědictví) a hledání v názvech nařízení; české téma se
  přeloží na anglický výraz, název česky pokud existuje. Opravy
  (corrigenda) se vyřazují.
- Limity: SPARQL dotazy musí být ohraničené typem a datem, jinak
  endpoint neodpovídá; první načtení klíčových předpisů trvá ~20 s,
  pak cache 24 h. Hledá se jen v názvech nařízení, ne v plném textu.
- Ověřeno živě zvenku 19. 12. 2026 (7/7 klíčových předpisů s českými
  názvy, hledání „výživné“ vrátilo 4/2009). Ze serveru portálu zatím
  NOT_VERIFIED (nenasazeno).

## HUDOC (rozsudky ESLP)

- Zdroj: veřejné JSON rozhraní `hudoc.echr.coe.int/app/query/results`,
  bez klíče.
- Umí: hledání rozsudků velkého senátu a senátů podle tématu (české
  téma se přeloží na anglickou frázi), výchozí článek 8 (rodinný
  život), volitelně jen proti České republice. Metadata + odkaz na
  originál; text rozsudku se nekopíruje.
- Limity: výsledky jsou převážně anglicky/francouzsky; řazení určuje
  HUDOC. Cache 12 h.
- Ověřeno živě 19. 12. 2026 (článek 8 + CZE + „child custody“ vrátil
  skutečné rozsudky vč. Novák v. ČR 2026). Ze serveru NOT_VERIFIED.

## Datové schránky (ISDS)

- Zdroj: veřejný datový soubor Seznamu datových schránek pro orgány
  veřejné moci (`datovka.gov.cz/sds/datafile.do?service=seznam_ds_ovm`),
  bez přihlášení; zdroj se aktualizuje každé 3 hodiny, cache 12 h.
- Umí: ověření ID datové schránky instituce podle ID, IČO nebo názvu
  (soudy, úřady, OSPOD). Fyzické osoby se neověřují.
- Limity: webové služby ISDS (dsManage apod.) vyžadují přihlášení /
  certifikát (ověřeno: HTTP 401), proto se nepoužívají a žádné
  odesílání zpráv se neplánuje bez samostatného rozhodnutí a účtu.
- Ověřeno živě 19. 12. 2026 (19 111 OVM, Okresní soud v Pardubicích
  nalezen podle názvu i ID). Ze serveru NOT_VERIFIED.

## Endpointy

- `GET /api/external-legal/eurlex?q=` (bez q klíčové předpisy)
- `GET /api/external-legal/hudoc?q=&cze=1&article=8`
- `GET /api/external-legal/isds/verify?id=|ico=|name=`
- `GET /api/admin/external-legal/status` (jen ADMIN)
