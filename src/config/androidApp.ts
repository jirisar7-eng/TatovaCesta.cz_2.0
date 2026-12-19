// Veřejné informace o Android aplikaci Táta má právo — jediný zdroj
// textů a ověřovacích údajů pro stránku /aplikace. Při každém novém
// buildu APK je nutné současně aktualizovat tento soubor,
// public/android-app.json a nahrát přesně tentýž soubor ke stažení;
// SHA-256 patří ke konkrétnímu souboru, ne obecně k verzi.
export const ANDROID_APP_PATH = '/aplikace';
export const ANDROID_APP_ALIASES = [
  'aplikace',
  'apk',
  'android',
  'stahnout-aplikaci',
] as const;

export const androidApp = {
  name: 'Táta má právo',
  fileName: 'tata-ma-pravo-2.0.2.apk',
  version: '2.0.2',
  versionCode: 20002,
  packageName: 'cz.tatovacesta.tatamapravo',
  sizeBytes: 239336,
  sizeLabel: '239 336 B (přibližně 234 kB)',
  sha256: 'd7bb791236260a367808aec8f7bed2d805e2c34f4f132ab75c21978f29ab45cd',
  releasedAt: '19. 12. 2026',
  downloadUrl: 'https://status.tatovacesta.cz/tata-ma-pravo-2.0.2.apk',
  minAndroid: 'Android 8.0 (API 26) a novější',
  targetAndroid: 'Android 15 (API 35)',
  signature: 'Trvalý debug podpis projektu (mimo Google Play) — instalujte jen z této stránky a ověřte SHA-256 níže',
  deviceTest:
    'Instalace a první spuštění předchozího buildu byly ověřeny na zařízení; tento přebalený soubor s offline režimem a opravenou horní lištou čeká na opakovaný test na zařízení.',
  summary:
    'Android aplikace je tenký obal portálu tatovacesta.cz. Po přihlášení nabízí stejný obsah jako web, nativní výběr souborů pro nahrávání dokumentů, stahování přes systémového správce stahování a pravdivou offline obrazovku.',
  features: [
    'Celý portál Táta má právo v samostatné aplikaci',
    'Nahrávání dokumentů přes systémový výběr souboru',
    'Stahování dokumentů přes Android DownloadManager',
    'Externí odkazy, telefonní čísla a e-maily se otevírají v příslušných aplikacích',
    'Tlačítko Zpět prochází historii portálu',
    'Offline veřejný obsah a krizová čísla po předchozím online načtení',
    'Automatický návrat z offline obrazovky po obnovení připojení',
    'Bílá horní i dolní systémová lišta sladěná s hlavičkou portálu',
  ],
  permissions: [
    'INTERNET — načítání portálu a jeho funkcí',
    'ACCESS_NETWORK_STATE — zjištění návratu připojení pro offline režim',
    'Poloha jen tehdy, když ji konkrétní stránka portálu vyžádá a uživatel ji povolí',
  ],
  limitations: [
    'Účet, vlastní spis, CoParent a odesílání formulářů potřebují připojení k internetu.',
    'Offline se zobrazí uložený veřejný obsah; osobní stránky se do offline cache neukládají.',
    'Systémové Web Push notifikace fungují v prohlížeči a PWA, ne uvnitř Android WebView.',
    'Přihlášení e-mailem funguje; Google nebo Microsoft může přihlášení uvnitř WebView odmítnout.',
    'Aplikace zatím není v Google Play, instaluje se přímo ze souboru APK.',
    'Informace v aplikaci nejsou právní poradenství a právní obsah čeká odbornou revizi.',
  ],
  installSteps: [
    'Stáhněte soubor tata-ma-pravo-2.0.2.apk tlačítkem na této stránce.',
    'Otevřete stažený soubor. Android se může zeptat, zda prohlížeči nebo správci souborů povolíte instalaci aplikací z tohoto zdroje.',
    'Instalaci potvrďte a po dokončení aplikaci otevřete.',
    'Pokud Android nebo Play Protect zobrazí varování, zkontrolujte název souboru a SHA-256 uvedené na této stránce. Při neshodě soubor neinstalujte.',
  ],
  notesCs:
    'Verze 2.0.2 přidává Android aplikaci, offline veřejný obsah, soukromé zprávy, systémové notifikace na webu a PWA, veřejný profil Sofie a changelog.',
  notesSk:
    'Verzia 2.0.2 pridáva Android aplikáciu, offline verejný obsah, súkromné správy, systémové notifikácie na webe a PWA, verejný profil Sofie a changelog.',
} as const;
