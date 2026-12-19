# Soukromé zprávy mezi uživateli

Přihlášení uživatelé si mohou posílat soukromé zprávy na samostatné
stránce `/portal/zpravy` oddělené od Můj profil a správa účtu, ve
stejné schránce jako odpovědi Sofie.

- Nová zpráva se posílá na přesný e-mail účtu příjemce (včetně
  propojeného Google/Microsoft e-mailu). Portál nezveřejňuje seznam
  uživatelů ani jejich e-maily.
- Na přijatou i odeslanou zprávu lze odpovědět přímo ze schránky;
  server druhého účastníka odvodí ze záznamu, e-mail se nezobrazuje.
- Obsah vidí jen odesílatel a příjemce. Cizí zpráva nejde přečíst,
  označit jako přečtenou ani na ni odpovědět.
- Odesílání je omezené na 60 zpráv za hodinu na účet. Sobě zprávu
  poslat nejde; neaktivní účty zprávy neposílají ani nepřijímají.
- Push notifikace „Nová soukromá zpráva“ (kategorie Soukromé zprávy)
  nenese jméno odesílatele, předmět ani obsah.
- Zprávy od Sofie se dál mažou po 7 dnech. Zprávy mezi uživateli
  zůstávají ve schránce; při smazání účtu se mažou s ním.

API (jen přihlášený uživatel, `Cache-Control: no-store`):

- `GET /api/private-messages?limit=&offset=` — spojená schránka
  (Sofie + uživatelé), počty nepřečtených jen z přijatých zpráv.
- `POST /api/private-messages` — `{ to, subject?, body }`.
- `POST /api/private-messages/:id/reply` — `{ subject?, body }`.
- `POST /api/private-messages/:id/read` — jen příjemce, idempotentní.
