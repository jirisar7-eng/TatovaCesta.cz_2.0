import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8');
const theme = read('android/app/src/main/res/values/themes.xml');
const main = read(
  'android/app/src/main/java/cz/tatovacesta/tatamapravo/MainActivity.java',
);

// Hlavička portálu je bílá: stavový i navigační řádek bílý
// s tmavými ikonami, žádný tmavý pruh nad webem.
assert.match(theme, /android:statusBarColor">#ffffff</);
assert.match(theme, /android:navigationBarColor">#ffffff</);
assert.match(theme, /android:windowLightStatusBar">true</);
assert.match(theme, /android:windowLightNavigationBar">true</);
assert.match(theme, /android:windowBackground">#ffffff</);
assert.ok(!theme.includes('#0f172a'), 'tmavá barva lišt pryč');

// Android 15+ kreslí edge-to-edge: obsah musí být odsazený pod
// systémové lišty a výřez displeje, jinak čas a ikony překryjí
// logo a tlačítka hlavičky.
assert.match(main, /applySystemBarInsets\(root\)/);
assert.match(main, /setOnApplyWindowInsetsListener/);
assert.match(main, /WindowInsets\.Type\.systemBars\(\)/);
assert.match(main, /WindowInsets\.Type\.displayCutout\(\)/);
assert.match(main, /view\.setPadding\(bars\.left, bars\.top, bars\.right, bars\.bottom\)/);
assert.match(main, /APPEARANCE_LIGHT_STATUS_BARS/);
assert.match(main, /APPEARANCE_LIGHT_NAVIGATION_BARS/);
assert.match(main, /setStatusBarColor\(Color\.WHITE\)/);
// WebView už není přímo obsah okna bez odsazení.
assert.ok(!main.includes('setContentView(webView)'), 'WebView v kořenovém rámci');

console.log('apk-status-bar: PASS');
