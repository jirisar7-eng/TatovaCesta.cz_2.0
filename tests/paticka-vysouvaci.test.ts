import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');
const footer = read('src/components/Footer.tsx');

// Výchozí stav je sbalený (kompaktní lišta), ne obří patička.
assert.ok(footer.includes('const [expanded, setExpanded] = useState(false)'));
assert.ok(!footer.includes('py-10 md:py-12'), 'původní obří odsazení je pryč');

// Kompaktní lišta: logo, copyright, krizové tlačítko a přepínač.
assert.ok(footer.includes('Kompaktní lišta — vždy viditelná'));
assert.ok(footer.includes("handleNav('/sos-plan')"));
assert.ok(footer.includes('🚨 Potřebuji pomoc'));

// Přepínač je přístupný: aria-expanded/controls, cíl min. 44 px,
// popisky pro oba stavy a otáčející se šipka.
assert.ok(footer.includes('aria-expanded={expanded}'));
assert.ok(footer.includes('aria-controls="footer-rozbaleny-obsah"'));
assert.ok(footer.includes("'Sbalit patičku' : 'Rozbalit patičku'"));
assert.ok(footer.includes('onClick={() => setExpanded((v) => !v)}'));
assert.ok(footer.includes('ChevronDown'));
assert.ok(footer.includes("expanded ? 'rotate-180' : ''"));
const toggle = footer.split('aria-controls="footer-rozbaleny-obsah"')[1].split('</button>')[0];
assert.ok(footer.split('Rozbalit patičku')[0].includes('min-h-[44px]'));

// Rozbalitelný obsah: animace výšky, ve sbaleném stavu skrytý
// i pro čtečku a klávesnici (invisible + aria-hidden).
assert.ok(footer.includes('id="footer-rozbaleny-obsah"'));
assert.ok(footer.includes('aria-hidden={!expanded}'));
assert.ok(footer.includes("expanded ? 'grid-rows-[1fr] visible' : 'grid-rows-[0fr] invisible'"));
assert.ok(footer.includes('transition-[grid-template-rows]'));

// Sponzoři jsou ve vždy viditelné části patičky (před rozbalitelným
// obsahem), právě jednou — ne schovaní až po rozbalení, ne dvakrát.
const visiblePart = footer.split('id="footer-rozbaleny-obsah"')[0];
for (const text of [
  'Sponzoři a partneři — vždy viditelná část patičky',
  'Děkujeme našim sponzorům a technologickým partnerům:',
  'ALGOTECH a.s.',
  'WEDOS Internet, a.s.',
  'FORPSI',
]) {
  assert.ok(visiblePart.includes(text), `ve viditelné části patičky chybí: ${text}`);
}
assert.equal(footer.split('Děkujeme našim sponzorům').length - 1, 1, 'sponzoři jsou v patičce právě jednou');
assert.ok(visiblePart.includes("handleNav('/partneri')"));
assert.ok(visiblePart.includes('min-h-[44px]'));

// Plný obsah po rozbalení zůstává celý: odkazy, ekosystém
// i právní informace, desktop i mobil.
for (const text of [
  'Krizová pomoc',
  'Právní poradna',
  'Komunitní fórum',
  'Táta-Parťák',
  'Judikatura',
  'Dokumenty',
  'Kalendář',
  'Podpořte nás & Vznik připravovaného spolku',
  'Changelog — co je nového',
  'Android aplikace — APK',
  'Ekosystém Synthesis',
  'Přehled projektů',
  'Ochrana osobních údajů',
  'Podmínky používání',
  'Cookies',
  'Rychlá navigace',
  'Právní informace',
]) {
  assert.ok(footer.includes(text), `v patičce chybí: ${text}`);
}
assert.ok(footer.includes("handleNav('/partneri')"));
assert.ok(footer.includes("handleNav('/projekty')"));
assert.ok(footer.includes("handleNav('/changelog')"));
assert.ok(footer.includes("handleCompliance('gdpr'"));
assert.ok(footer.includes("handleCompliance('terms'"));
assert.ok(footer.includes("handleCompliance('cookies')"));

// Plovoucí tlačítko „Zeptat se Sofie“ nepřekrývá tlačítka patičky:
// patička drží pod obsahem volnou zónu (vč. safe-area) a tlačítko
// chatu sedí v ní, ne na tlačítku Rozbalit patičku.
assert.ok(footer.includes('pb-[calc(6rem+env(safe-area-inset-bottom))]'));
assert.ok(footer.includes('sm:pb-[calc(7rem+env(safe-area-inset-bottom))]'));
const chat = read('src/components/sofie/SofieChatWindow.tsx');
// Tlačítko sedí výš — nad cookie bannerem i PWA výzvou podle jejich
// skutečné výšky, aby nezakrývalo obsah, který nejde posunout.
assert.ok(chat.includes('var(--tatovacesta-cookie-banner-height, 0px) + var(--tatovacesta-pwa-prompt-height, 0px) + 1.75rem'));
assert.ok(!chat.includes('fixed bottom-4 right-4'), 'staré umístění tlačítka chatu je pryč');
const cookieBanner = read('src/components/common/CookieConsentBanner.tsx');
assert.ok(cookieBanner.includes('useBottomOverlayHeight(COOKIE_BANNER_HEIGHT_VAR'));
const pwaPrompt = read('src/components/common/PWAInstallPrompt.tsx');
assert.ok(pwaPrompt.includes('useBottomOverlayHeight(PWA_PROMPT_HEIGHT_VAR'));
assert.ok(pwaPrompt.includes('var(--tatovacesta-cookie-banner-height, 0px) + 1rem'), 'PWA výzva sedí nad cookie bannerem');
const overlayHook = read('src/hooks/useBottomOverlayHeight.ts');
assert.ok(overlayHook.includes('ResizeObserver'), 'výška banneru se měří živě, ne odhadem');
assert.ok(overlayHook.includes('removeProperty'), 'po skrytí banneru se tlačítko vrátí dolů');

// Changelog vysouvací patičku pravdivě uvádí.
assert.ok(read('src/config/changelog.ts').includes('sponzory ve viditelné části'));

console.log('paticka-vysouvaci: OK');
