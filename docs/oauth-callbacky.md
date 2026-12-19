# OAuth callbacky Google a Microsoft

Přesné hodnoty k registraci v konzolích poskytovatelů:

- Google (Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client → Authorized redirect URIs):
  `https://tatovacesta.cz/api/auth/google/callback`
- Microsoft (Microsoft Entra → App registrations → Authentication → Redirect URIs, platforma Web):
  `https://tatovacesta.cz/api/auth/microsoft/callback`

Chyba `redirect_uri_mismatch` (Google) / `invalid_request: redirect_uri is not valid`
(Microsoft) znamená, že registrovaná hodnota v konzoli se liší — typicky stará
doména, www varianta nebo jiná cesta. Kód posílá kanonickou adresu z
`PUBLIC_BASE_URL` (výchozí `https://tatovacesta.cz`), případně explicitní
`GOOGLE_REDIRECT_URI` / `MICROSOFT_REDIRECT_URI` ze serverového prostředí.
Hodnoty v konzolích musí sedět znak po znaku včetně https a bez lomítka na konci.
