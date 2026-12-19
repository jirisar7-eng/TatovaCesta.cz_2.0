# Důkaz zálohy a zkoušky obnovy — 19. 12. 2026

Bez osobních dat: jen velikosti, hash a souhrnné počty tabulek/řádků.

- Čas: 19. 12. 2026 21:57 Europe/Prague, přes Cockpit terminál serveru.
- Záloha produkční databáze `tatovacesta_prod3` příkazem pg_dump
  správným databázovým uživatelem do souboru mimo databázi,
  oprávnění 600.
- Velikost: 9 636 409 B (nenulová).
- SHA-256: `1db3d36e39217bdade7473bcd33818423164898ad331d5a39d1b453bde740ce2`
- Zkouška obnovy: dump obnovený do oddělené testovací databáze
  s ON_ERROR_STOP=1, výsledek RESTORE_OK.
- Obnovená databáze: 150 tabulek ve schématu public,
  `_prisma_migrations` 31 řádků, vzorkové souhrnné počty řádků
  klíčových tabulek odpovídaly produkci v čase zálohy.
- Testovací databáze po zkoušce smazaná, ověřeno dotazem.
- Produkční data nebyla změněna, nic nebylo nasazeno.

NOT_VERIFIED: záloha klíče trezoru mimo server, migrace nové verze
na kopii produkční databáze, obnova celé aplikace proti obnovené
databázi (health a přihlášení).
