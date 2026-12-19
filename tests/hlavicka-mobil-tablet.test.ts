import assert from 'node:assert';
import fs from 'node:fs';

const read = (path: string) => fs.readFileSync(path, 'utf8');
const header = read('src/components/Header.tsx');
const standard = read('src/components/header/StandardControls.tsx');
const compact = read('src/components/header/CompactControls.tsx');
const dropdown = read('src/components/header/UserDropdown.tsx');
const useHeader = read('src/components/header/useHeader.ts');
const messagesButton = read('src/components/header/MessagesButton.tsx');
const logo = read('src/components/common/Logo.tsx');

// Tablet/desktop: přepínač vrstev má všechny čtyři části, na tabletu
// jen ikony (popisky od lg), vždy s aria-label a aria-pressed.
for (const label of ['Veřejnost', 'Můj Portál', 'Team', 'CMS']) {
  assert.ok(standard.includes(label), `přepínač obsahuje ${label}`);
}
assert.ok(standard.includes("layerLabelClassName = 'hidden lg:inline"), 'popisky přepínače až od lg');
assert.ok((standard.match(/aria-pressed=/g) || []).length >= 4, 'přepínač hlásí aktivní část');
assert.ok(standard.includes('role="group"'), 'přepínač je skupina');

// Dotykové cíle min. 44 px v obou variantách i v profilovém menu.
assert.ok(standard.includes('min-h-11 min-w-11'), 'tlačítka přepínače mají 44 px');
assert.ok(standard.includes('min-h-11 px-3 rounded-xl'), 'MENU a auth mají 44 px');
assert.ok(compact.includes('w-11 h-11'), 'mobilní tlačítka mají 44 px');
assert.ok(dropdown.includes('min-h-11'), 'položky profilu mají 44 px');
assert.ok(!standard.includes('py-1 rounded-md'), 'žádné malé cíle přepínače');

// Jedno téma bez duplicit: Team/CMS jsou na tabletu/desktopu jen
// v přepínači, v profilu jen na mobilu (showLayerLinks).
assert.ok(standard.includes('showLayerLinks={false}'), 'profil na tabletu/desktopu bez duplicit Team/CMS');
assert.ok(compact.includes('showLayerLinks'), 'profil na mobilu nabízí Team/CMS');
assert.ok(dropdown.includes('showLayerLinks && isAuthorizedTeam'), 'Team v profilu jen s showLayerLinks');
assert.ok(dropdown.includes('showLayerLinks && isAuthorizedAdmin'), 'Administrace v profilu jen s showLayerLinks');

// Profil: sdílené menu, přístupnost, šířka nepřeteče mobil.
assert.ok(standard.includes('<UserDropdown'), 'standardní hlavička používá sdílené profilové menu');
assert.ok(compact.includes('<UserDropdown'), 'mobilní hlavička používá sdílené profilové menu');
assert.ok(dropdown.includes('max-w-[calc(100vw-1.5rem)]'), 'profilové menu nepřeteče obrazovku');
assert.ok(standard.includes('aria-haspopup="menu"') && compact.includes('aria-haspopup="menu"'), 'profil hlásí menu');
assert.ok(useHeader.includes("e.key !== 'Escape'"), 'Escape zavírá menu i profil');

// Mobil: MENU, Můj Portál a profil; Veřejnost je logo, ne další ikona.
assert.ok(compact.includes('header-mobile-portal-btn'), 'mobil má Můj Portál');
assert.ok(!compact.includes('header-mobile-public-btn'), 'mobil nemá duplicitní Veřejnost');
assert.ok(compact.includes("mobileMenuOpen ? 'Zavřít hlavní menu'"), 'MENU hlásí stav i na mobilu');

// Logo se neláme; v hlavičce je na mobilu kompaktní (podtitul až od sm),
// jinak logo + ikony přetečou a profil se ořízne (fotka Jiřího 19. 12.).
assert.ok(logo.includes('whitespace-nowrap'), 'název loga se neláme');
assert.ok(logo.includes('compactOnMobile'), 'logo umí kompaktní mobilní režim');
assert.ok(logo.includes("'hidden sm:block'"), 'podtitul v hlavičce až od sm');
assert.ok(header.includes('compactOnMobile'), 'hlavička používá kompaktní logo');
assert.ok(header.includes('hidden min-[480px]:inline-flex'), 'zeměkoule jazyků na úzkém mobilu v menu, ne v hlavičce');
const hero = read('src/puck/adapters/HeroAdapter.tsx');
assert.ok(hero.includes('py-10 sm:py-16'), 'hero je na mobilu kratší, CTA nepadá pod plovoucí tlačítko');
const chat = read('src/components/sofie/SofieChatWindow.tsx');
assert.ok(chat.includes('min-[480px]:hidden') && chat.includes('>Sofie</span>'), 'pilulka chatu je na mobilu jen „Sofie“');
assert.ok(header.includes('min-h-16'), 'hlavička má pevnou minimální výšku');

// První vykreslení podle šířky okna, mobil neproblikne desktopovou variantou.
assert.ok(useHeader.includes('window.innerWidth'), 'počáteční šířka z okna');

// Ikona soukromých zpráv po přihlášení v obou variantách, s odznakem
// nepřečtených (notifikace) a cílem 44 px; nepřihlášený ji nevidí.
assert.ok(standard.includes('header-messages-btn'), 'tablet/desktop má ikonu zpráv');
assert.ok(compact.includes('header-mobile-messages-btn'), 'mobil má ikonu zpráv');
assert.ok(standard.includes('currentUser &&') && standard.includes('<MessagesButton'), 'ikona zpráv jen po přihlášení');
assert.ok(compact.indexOf('currentUser ?') < compact.indexOf('<MessagesButton'), 'mobilní ikona zpráv jen po přihlášení');
assert.ok(messagesButton.includes("'/api/private-messages?limit=1&offset=0'"), 'odznak čte jen počet nepřečtených');
assert.ok(messagesButton.includes('unreadCount > 99'), 'odznak má strop 99+');
assert.ok(messagesButton.includes('60_000'), 'odznak se obnovuje každou minutu');
assert.ok(messagesButton.includes('visibilitychange'), 'odznak se obnoví při návratu na kartu');
assert.ok(messagesButton.includes('w-11 h-11'), 'ikona zpráv má cíl 44 px');
assert.ok(messagesButton.includes('nepřečtených'), 'ikona hlásí počet nepřečtených čtečce');
assert.ok(standard.includes("onNavigate('/portal/zpravy')") && compact.includes("onNavigate('/portal/zpravy')"), 'ikona vede do soukromých zpráv');

console.log('hlavicka-mobil-tablet: PASS');
