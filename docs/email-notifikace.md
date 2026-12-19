# E-mailové notifikace portálu Táta má právo

Stav: kód napojený lokálně 19. 12. 2026, nasazení a skutečné doručení
z produkce NOT_VERIFIED (závisí na SMTP v serverovém `.env`).

## Co chodí e-mailem

Stejné události jako systémové (Web Push) notifikace, každá podle
nastavení kategorie v profilu uživatele (11 kategorií, e-mail a push
zvlášť):

- připomínky termínů a lhůt z Můj případ (24 h předem),
- CoParent: zpráva, žádost, rozhodnutí o žádosti/výdaji, výdaj, dohoda,
  nový sdílený obsah, přijatá pozvánka,
- odpověď Sofie přihlášenému tazateli,
- nová soukromá zpráva (e-mail výchozí vypnutý, zapíná si uživatel).

Do e-mailu nikdy nejde obsah zpráv, částky ani text dotazu/odpovědi —
jen nadpis události, obecná věta a odkaz na portál. Bezpečnostní
e-maily (reset hesla adminem, vytvoření účtu, smazání účtu, uvítání)
chodí dál přes stejný SMTP kanál.

Kategorie bez vlastní události (novinky portálu, články, právo a
judikatura, komunita, změny ve spisu, administrace) mají nastavení
připravené; hromadné rozesílání novinek/článků se záměrně neposílá,
dokud o tom nerozhodne majitel.

## Nastavení na serveru (`.env`, hodnoty nikdy do Gitu)

```
SMTP_HOST=<mail server, např. Mailcow>
SMTP_PORT=587        # 587 STARTTLS, 465 implicitní TLS
SMTP_USER=<schránka pro odesílání>
SMTP_PASS=<heslo schránky>
SMTP_FROM=<odesílací adresa, např. info@tatovacesta.cz>
# SMTP_SECURE=true   # jen pokud port není 465 a server vyžaduje implicitní TLS
```

Bez kompletního SMTP se nic neposílá a API to pravdivě hlásí
(`emailConfigured: false`, zkušební e-mail vrátí 503). Ověření po
nasazení: v profilu → Notifikace → „Poslat zkušební e-mail"
(max. 1× za minutu, jen na adresu vlastního účtu).
