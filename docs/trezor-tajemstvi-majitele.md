# Trezor tajemství majitele

Zabezpečená složka tajemství v portálu Táta má právo (19. 12. 2026).
Určená výhradně účtu Jiřího; Sofie do ní tajemství ukládá, nikdy je nečte.

## Role SUPER_ADMIN_OWNER (majitel)

- Nová role nad `SUPER_ADMIN` (hierarchie 7), migrace ji přidá do enumu
  `UserRoleType` a povýší jediný účet `sarji@seznam.cz`.
- Roli nelze udělit přes API, administraci ani agentní token
  (`updateUserRole`, `isValidRole` ji odmítají). Účet majitele nemůže
  upravovat nikdo jiný než majitel.
- Pro trezor nestačí samotná role: server vyžaduje současně roli
  `SUPER_ADMIN_OWNER`, e-mail majitele (`OWNER_ACCOUNT_EMAIL`, výchozí
  `sarji@seznam.cz`), aktivní účet a dvoufázové ověření (2FA) jako u
  ostatních admin rolí.

## Šifrování

- Hodnoty se ukládají výhradně šifrované AES-256-GCM, náhodné IV pro
  každý záznam, AAD váže šifrotext na vlastníka a záznam.
- Klíč `SECRET_VAULT_KEY` (32 bajtů, base64 nebo hex) žije jen v
  serverovém prostředí, nikdy v kódu, Gitu ani DB. Bez klíče je trezor
  uzavřený (fail-closed, 503), plaintext se nikdy neukládá.
- Ztráta klíče znamená ztrátu obsahu trezoru. Klíč zálohovat mimo server.

## Přístup

| Cesta | Kdo | Co smí |
|---|---|---|
| `GET /api/admin/secret-vault` | majitel (session + 2FA) | seznam bez hodnot |
| `POST /api/admin/secret-vault` | majitel | přidat záznam |
| `POST /api/admin/secret-vault/:id/reveal` | majitel | odhalit hodnotu |
| `DELETE /api/admin/secret-vault/:id` | majitel | tvrdé smazání včetně šifrotextu |
| `POST /api/agent/vault/deposit` | agentní token Sofie, scope `vault:write`, role SUPER_ADMIN+ | jen zapsat, nikdy číst/listovat/mazat |

Vlastník záznamu se určuje na serveru (účet majitele), vkladatel ho
nemůže zvolit ani přesměrovat. Odpovědi mají `Cache-Control: no-store`,
endpointy jsou rate-limitované.

## Audit

Každý vklad, výpis, odhalení, smazání i odepřený pokus se zapisuje do
`AuditLog` (modul `SECRET_VAULT`) s aktérem a IP. Audit nikdy neobsahuje
hodnotu tajemství, jen id a popisek záznamu.

## Nasazení (čeká na schválení Jiřího)

1. Nastavit `SECRET_VAULT_KEY` v serverovém `.env` (vygenerovat 32
   náhodných bajtů, base64) a zálohovat mimo server.
2. `prisma migrate deploy` (dvě migrace: role + tabulka, povýšení účtu).
3. Jiří si aktivuje 2FA, pokud ji ještě nemá (role ji vyžaduje).
4. Sofii vydat agentní token se scope `vault:write` pro ukládání.
5. Obrazovka: administrace → Trezor tajemství (`/administrace/trezor`),
   viditelná jen majiteli.
