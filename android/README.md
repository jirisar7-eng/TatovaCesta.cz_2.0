# Táta má právo — Android APK

Tenký Android WebView obal nad portálem https://tatovacesta.cz/.
Jedna platforma: APK ukazuje stejný web, účet i data jako prohlížeč,
vše běží na serveru. Nativní kód (`MainActivity.java`) řeší jen
výběr souboru pro nahrání dokumentů, stahování přes systémový
DownloadManager, externí odkazy (tel:, mailto:, cizí weby ven do
prohlížeče), tlačítko Zpět, polohu na vyžádání stránky a pravdivou
offline obrazovku s tlačítkem Zkusit znovu.

- package: `cz.tatovacesta.tatamapravo`
- verze: shodná s `package.json` portálu (2.0.2), versionCode
  odvozený jako major*10000+minor*100+patch (20002)
- minSdk 26, targetSdk 35
- oprávnění: `INTERNET`, poloha jen na vyžádání stránky a se
  souhlasem uživatele. Bez úložiště, kamery, mikrofonu i volání.
- podpis: trvalý debug klíč `../../android-debug.keystore`, stejný
  jako ostatní projekty Synthesis (certifikát SHA-256
  `5e9d6ffb…04cef`). Release build je nedebugovatelný, ale podepsaný
  debug klíčem; pro veřejnou distribuci bude potřeba rozhodnout
  o release podepisování.
- přihlášení e-mailem a heslem funguje v aplikaci; přihlášení přes
  Google/Microsoft může Google ve WebView odmítnout — pak použít
  e-mail, případně se přihlásit v prohlížeči.
- systémové Web Push notifikace ve WebView nefungují; kategorie
  a odběr zařízení platí pro prohlížeč/PWA.

Build ve VM (stejná ověřená SDK cesta jako u Sama):

```bash
android/scripts/build-apk.sh
```

Výstup: `~/workspace/goals/t-ta-m-pr-vo-2-0-website/files/tata-ma-pravo-<verze>.apk`,
skript ověří podpis (`apksigner verify`) a vypíše SHA-256.
Ikony jsou generované z `public/icon-512x512.png` do všech hustot
včetně adaptive foreground.
