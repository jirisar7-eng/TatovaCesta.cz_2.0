# Přidání portálu do vyhledávačů

Stav 19. 12. 2026: portál je částečně indexovaný (výsledky `site:tatovacesta.cz`
existují), `robots.txt` povoluje veřejné stránky a odkazuje na `sitemap.xml`,
každá veřejná stránka má titulek, popis, canonical a OG značky, na úvodu je
JSON-LD organizace a webu.

## Automaticky (bez účtu vlastníka)

- **IndexNow** (Seznam.cz, Bing, Yandex a další účastníci): veřejný klíč
  `7129ae41704b4c85885cb101cdcc4425` se servíruje na
  `https://tatovacesta.cz/7129ae41704b4c85885cb101cdcc4425.txt`.
  Po nasazení odeslat všechny URL ze sitemap:
  `node scripts/indexnow-submit.mjs`
  Odeslání je informace pro vyhledávače, ne záruka indexace.

## Vyžaduje účet vlastníka (Jiří)

- **Google Search Console**: přidat doménovou službu `tatovacesta.cz`,
  ověřit DNS TXT záznamem u FORPSI, odeslat `sitemap.xml`, požádat o indexaci úvodu.
- **Bing Webmaster Tools**: importovat z Google Search Console nebo ověřit
  meta značkou/souborem, odeslat sitemap.
- **Seznam Webmaster**: přidat web, ověřit, odeslat sitemap (vedle IndexNow).
- **Yandex Webmaster**: ověřit a odeslat sitemap (vedle IndexNow).

Google IndexNow nepodporuje a starý ping sitemap zrušil; pro Google rozhoduje
Search Console a běžné procházení odkazů.
