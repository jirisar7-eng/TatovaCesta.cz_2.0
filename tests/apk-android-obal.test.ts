import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8');
const manifest = read('android/app/src/main/AndroidManifest.xml');
const main = read('android/app/src/main/java/cz/tatovacesta/tatamapravo/MainActivity.java');
const gradle = read('android/app/build.gradle.kts');
const buildScript = read('android/scripts/build-apk.sh');
const pkg = JSON.parse(read('package.json'));

// Balíček, název a verze sedí s portálem.
assert.match(gradle, /applicationId = "cz\.tatovacesta\.tatamapravo"/);
assert.match(gradle, new RegExp(`versionName = "${pkg.version.replaceAll('.', '\\.')}"`));
assert.match(manifest, /android:label="Táta má právo"/);

// Minimální oprávnění: internet a poloha na vyžádání, nic dalšího.
assert.match(manifest, /android\.permission\.INTERNET/);
assert.match(manifest, /android\.permission\.ACCESS_FINE_LOCATION/);
for (const forbidden of [
  'ACCESS_BACKGROUND_LOCATION', 'READ_EXTERNAL_STORAGE',
  'WRITE_EXTERNAL_STORAGE', 'RECORD_AUDIO', 'CAMERA', 'CALL_PHONE',
  'REQUEST_INSTALL_PACKAGES',
]) {
  assert.ok(!manifest.includes(`android.permission.${forbidden}`), forbidden);
}
assert.match(manifest, /android:usesCleartextTraffic="false"/);
assert.match(manifest, /android:allowBackup="false"/);

// Obal načítá živý portál, cizí odkazy posílá ven, umí soubory,
// stahování, Zpět a pravdivou offline obrazovku.
assert.match(main, /https:\/\/tatovacesta\.cz\//);
assert.match(main, /onShowFileChooser/);
assert.match(main, /setDownloadListener/);
assert.match(main, /onBackPressed/);
assert.match(main, /showOfflinePage/);
assert.match(main, /onGeolocationPermissionsShowPrompt/);
assert.match(main, /TataMaPravoAndroid\//);

// Ikony ve všech hustotách včetně adaptive foreground (MIUI).
for (const density of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
  for (const icon of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
    assert.ok(existsSync(`android/app/src/main/res/mipmap-${density}/${icon}`), `${density}/${icon}`);
  }
}
assert.ok(existsSync('android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml'));

// Build skript: stejná SDK cesta a trvalý debug klíč jako ostatní projekty.
assert.match(buildScript, /android-debug\.keystore/);
assert.match(buildScript, /apksigner.*sign/s);
assert.match(buildScript, /apksigner.*verify/s);
assert.match(buildScript, /cz\.tatovacesta\.tatamapravo/);

console.log('apk-android-obal: PASS');
