import { NAVIGATION_ITEMS } from '../config/navigation';
import { prisma } from '../db/prisma.ts';
import { DEFAULT_HOMEPAGE_PUCK_DATA } from '../puck/defaultPageData';
import { legalDocumentsContent } from '../data/legalDocuments';

export async function seedCategoriesPages() {
    // 7. Categories & CMS Pages / Articles / FAQ
    const catJudikatura = await prisma.category.upsert({
      where: { slug: 'judikatura' },
      update: {},
      create: { slug: 'judikatura', name: 'Judikatura', description: 'Nálezy Ústavního a Nejvyššího soudu ČR' },
    });

    const catRady = await prisma.category.upsert({
      where: { slug: 'prakticke-rady' },
      update: {},
      create: { slug: 'prakticke-rady', name: 'Praktické rady', description: 'Metodiky pro komunikaci a postup' },
    });

    const catPsychologie = await prisma.category.upsert({
      where: { slug: 'psychologie' },
      update: {},
      create: { slug: 'psychologie', name: 'Psychologie', description: 'Dopady na zájem a zdraví dítěte' },
    });

    const catPartneri = await prisma.category.upsert({
      where: { slug: 'partneri-a-sponzori' },
      update: {},
      create: { slug: 'partneri-a-sponzori', name: 'Partneři a Sponzoři', description: 'Podporovatelé našeho projektu' },
    });

    // Pages
    const pagesToSeed = [
      {
        slug: 'home',
        title: 'Táta má právo • Hlavní strana',
        content: JSON.stringify(DEFAULT_HOMEPAGE_PUCK_DATA),
        published: true,
        seoTitle: 'Táta má právo | Opatrovnictví & Dítě v rozvodu',
        seoDescription: 'Komplexní podpora otců v opatrovnickém řízení se zaměřením na nejlepší zájem dítěte.',
      },
      {
        slug: 'o-projektu',
        title: 'O projektu Táta má právo',
        content: 'Projekt **Táta má právo** vznikl jako reakce na dlouhodobé nerovnosti v opatrovnickém soudnictví. Naším primárním cílem je obhajoba nezpochybnitelného práva každého dítěte na plnohodnotnou výchovu oběma rodiči.',
        published: true,
        seoTitle: 'O nás a našem poslání | Táta má právo',
        seoDescription: 'Informace o projektu Táta má právo, našem poslání, hodnotách a týmu.',
      },
      {
        slug: 'zivotni-situace',
        title: 'Životní situace a právní průvodce',
        content: 'Opatrovnické řízení vyžaduje chladnou hlavu, znalost zákona o rodině (občanského zákoníku) a aktivní součinnost s OSPOD. Zde naleznete základní metodiku krok za krokem.',
        published: true,
        seoTitle: 'Životní situace otců v opatrovnickém řízení | Táta má právo',
        seoDescription: 'Průvodce opatrovnickým řízením, součinnost s OSPOD a soudní praxe v ČR.',
      },
      {
        slug: 'clanky',
        title: 'Články, judikatura a metodiky',
        content: 'Odborné články, rozbory soudních rozhodnutí a praktická doporučení pro otce v opatrovnické praxi.',
        published: true,
        seoTitle: 'Články a judikatura k opatrovnictví | Táta má právo',
        seoDescription: 'Aktuální judikáty Ústavního soudu, návody k OSPOD a odborná doporučení.',
      },
      {
        slug: 'faq',
        title: 'Časté dotazy (FAQ)',
        content: 'Odpovědi na nejčastější otázky otců ohledně střídavé péče, výživného, OSPOD a soudu.',
        published: true,
        seoTitle: 'Časté otázky a odpovědi | Táta má právo',
        seoDescription: 'Časté dotazy týkající se opatrovnického řízení, OSPOD a práv dětí.',
      },
      {
        slug: 'kontakt',
        title: 'Kontakt a bezplatná poradna',
        content: 'Máte dotaz nebo potřebujete poradit? Napište nám přes náš kontaktní formulář nebo na info@tatovacesta.cz.',
        published: true,
        seoTitle: 'Kontaktujte nás | Táta má právo',
        seoDescription: 'Kontaktní údaje a bezplatná poradna pro otce v krizové situaci.',
      },
      {
        slug: 'podminky-uzivani',
        title: 'Podmínky užívání portálu',
        content: 'Všechny informace poskytované v rámci portálu Táta má právo mají informativní a osvětový charakter. Nenahrazují individuální právní nebo psychologickou péči poskytovanou advokáty či licencovanými terapeuty.',
        published: true,
        seoTitle: 'Podmínky užívání portálu | Táta má právo',
        seoDescription: 'Právní informace o používání webového portálu Táta má právo.',
      },
      {
        slug: 'gdpr',
        title: 'Ochrana osobních údajů (GDPR)',
        content: 'Portál Táta má právo zpracovává osobní údaje výhradně pro účely správy účtu, posílení bezpečnosti a umožnění využívání modulů. Vaše údaje nejsou předávány třetím stranám bez vašeho výslovného souhlasu.',
        published: true,
        seoTitle: 'Ochrana osobních údajů (GDPR) | Táta má právo',
        seoDescription: 'Informace o zpracování a ochraně osobních údajů uživatelů.',
      },
      {
        slug: 'dobrovolnictvi',
        title: 'Dobrovolnictví a mentorská síť',
        content: 'Propojujeme zkušené otce, kteří úspěšně prošli opatrovnickým řízením, s táty, kteří jsou na začátku a potřebují lidskou oporu a sdílení zkušeností.',
        published: true,
        seoTitle: 'Zapojte se do dobrovolnictví a mentoringu | Táta má právo',
        seoDescription: 'Staňte se mentorem nebo požádejte o pomoc zkušeného otce.',
      },
      {
        slug: 'ai-prohlaseni',
        title: 'Prohlášení o využití umělé inteligence (AI)',
        content: 'Výstupy generované AI asistentem jsou automatizovaným rozborem textových podkladů. Výstupy nemají charakter právní rady a vyžadují verifikaci lidským odborníkem.',
        published: true,
        seoTitle: 'Prohlášení o AI technologiích | Táta má právo',
        seoDescription: 'Informace o využití a limitech AI nástrojů na portálu.',
      },
      {
        slug: 'crisis',
        title: 'Krizový Akční Plán SOS',
        content: '# Krizový Akční Plán SOS\n\n**Kategorie:** 🚨 KRIZOVÁ POMOC & KOMUNITA\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Krizový Akční Plán SOS | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'forum',
        title: 'Komunitní Diskuzní Fórum',
        content: '# Komunitní Diskuzní Fórum\n\n**Kategorie:** 🚨 KRIZOVÁ POMOC & KOMUNITA\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Komunitní Diskuzní Fórum | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'stories',
        title: 'Osobní Příběhy Tátů',
        content: '# Osobní Příběhy Tátů\n\n**Kategorie:** 🚨 KRIZOVÁ POMOC & KOMUNITA\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Osobní Příběhy Tátů | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'memento',
        title: 'Memento Opatrovnických Bojů',
        content: '# Memento Opatrovnických Bojů\n\n**Kategorie:** 🚨 KRIZOVÁ POMOC & KOMUNITA\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Memento Opatrovnických Bojů | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'advice',
        title: 'Právní Poradna & Zodpovězené Dotazy',
        content: '# Právní Poradna & Zodpovězené Dotazy\n\n**Kategorie:** 🚨 KRIZOVÁ POMOC & KOMUNITA\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Právní Poradna & Zodpovězené Dotazy | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'support',
        title: 'Podpora Projektu & Transparentní Dary',
        content: '# Podpora Projektu & Transparentní Dary\n\n**Kategorie:** 🚨 KRIZOVÁ POMOC & KOMUNITA\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Podpora Projektu & Transparentní Dary | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'opatrovnicka-agenda',
        title: 'Opatrovnická agenda krok za krokem',
        content: '# Opatrovnická agenda krok za krokem\n\n**Kategorie:** ⚖️ OPATROVNICTVÍ, PRÁVO & JUDIKATURA\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Opatrovnická agenda krok za krokem | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'rights',
        title: 'Práva Otců & Ústava ČR (LZPS)',
        content: '# Práva Otců & Ústava ČR (LZPS)\n\n**Kategorie:** ⚖️ OPATROVNICTVÍ, PRÁVO & JUDIKATURA\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Práva Otců & Ústava ČR (LZPS) | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'judikatura',
        title: 'Precedenty & Judikatura ÚS/NS ČR',
        content: '# Precedenty & Judikatura ÚS/NS ČR\n\n**Kategorie:** ⚖️ OPATROVNICTVÍ, PRÁVO & JUDIKATURA\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Precedenty & Judikatura ÚS/NS ČR | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'ke-stazeni',
        title: 'Ke Stažení & Oficiální Dokumenty',
        content: '# Ke Stažení & Oficiální Dokumenty\n\n**Kategorie:** ⚖️ OPATROVNICTVÍ, PRÁVO & JUDIKATURA\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Ke Stažení & Oficiální Dokumenty | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'state-laws',
        title: 'e-Sbírka & e-Legislativa REST API Portal',
        content: '# e-Sbírka & e-Legislativa REST API Portal\n\n**Kategorie:** 🏛️ STÁTNÍ DATA & REGISTRY\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'e-Sbírka & e-Legislativa REST API Portal | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'state-statistics',
        title: 'ČSÚ & MPSV Demografické & Soudní Statistiky',
        content: '# ČSÚ & MPSV Demografické & Soudní Statistiky\n\n**Kategorie:** 🏛️ STÁTNÍ DATA & REGISTRY\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'ČSÚ & MPSV Demografické & Soudní Statistiky | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'pripadova-databaze',
        title: 'Případová Databáze Rozsudků',
        content: '# Případová Databáze Rozsudků\n\n**Kategorie:** 🏛️ STÁTNÍ DATA & REGISTRY\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Případová Databáze Rozsudků | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'knihovna-studii',
        title: 'Knihovna Vědeckých Studií & Psychologie',
        content: '# Knihovna Vědeckých Studií & Psychologie\n\n**Kategorie:** 🎓 EDUKAČNÍ AKADEMIE\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Knihovna Vědeckých Studií & Psychologie | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'videoteka',
        title: 'Edukační Videotéka & SmartVideoEmbed',
        content: '# Edukační Videotéka & SmartVideoEmbed\n\n**Kategorie:** 🎓 EDUKAČNÍ AKADEMIE\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Edukační Videotéka & SmartVideoEmbed | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'vzdelavani',
        title: 'Akademie Tátů & Interaktivní Kvízy',
        content: '# Akademie Tátů & Interaktivní Kvízy\n\n**Kategorie:** 🎓 EDUKAČNÍ AKADEMIE\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Akademie Tátů & Interaktivní Kvízy | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'legal-wiki',
        title: 'Právní Wiki & Slovník Pojmů',
        content: '# Právní Wiki & Slovník Pojmů\n\n**Kategorie:** 🎓 EDUKAČNÍ AKADEMIE\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Právní Wiki & Slovník Pojmů | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'cesta-zakladatele',
        title: 'Příběh Zakladatele Synthesis OS',
        content: '# Příběh Zakladatele Synthesis OS\n\n**Kategorie:** 🎓 EDUKAČNÍ AKADEMIE\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Příběh Zakladatele Synthesis OS | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'user-portal',
        title: 'Moje Pracovna & Osobní Složka',
        content: '# Moje Pracovna & Osobní Složka\n\n**Kategorie:** 📂 OSOBNÍ PRACOVNA & SPRÁVA PŘÍPADU\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Moje Pracovna & Osobní Složka | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'profile',
        title: 'Profil Hráče / Uživatele & Identity Hub',
        content: '# Profil Hráče / Uživatele & Identity Hub\n\n**Kategorie:** 📂 OSOBNÍ PRACOVNA & SPRÁVA PŘÍPADU\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Profil Hráče / Uživatele & Identity Hub | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'coparent-hub',
        title: 'Spolurodičovský Hub (CoParent)',
        content: '# Spolurodičovský Hub (CoParent)\n\n**Kategorie:** 📂 OSOBNÍ PRACOVNA & SPRÁVA PŘÍPADU\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Spolurodičovský Hub (CoParent) | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'ai-assistant',
        title: 'AI Právní Asistent',
        content: '# AI Právní Asistent\n\n**Kategorie:** 🤖 CHYTRÉ AI NÁSTROJE & VALIDACE\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'AI Právní Asistent | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'ai-guide',
        title: 'Sémantický AI Průvodce Řízením',
        content: '# Sémantický AI Průvodce Řízením\n\n**Kategorie:** 🤖 CHYTRÉ AI NÁSTROJE & VALIDACE\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Sémantický AI Průvodce Řízením | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'ai-case-manager',
        title: 'Osobní Složka Případu & AI Strategický Asistent',
        content: '# Osobní Složka Případu & AI Strategický Asistent\n\n**Kategorie:** 🤖 CHYTRÉ AI NÁSTROJE & VALIDACE\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Osobní Složka Případu & AI Strategický Asistent | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'plan-pece',
        title: 'Simulátor Péče & Sourozenecké Soudržnosti',
        content: '# Simulátor Péče & Sourozenecké Soudržnosti\n\n**Kategorie:** 🤖 CHYTRÉ AI NÁSTROJE & VALIDACE\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Simulátor Péče & Sourozenecké Soudržnosti | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'centrum-formularu',
        title: 'Centrum Formulářů & Chytrý Editor',
        content: '# Centrum Formulářů & Chytrý Editor\n\n**Kategorie:** 🤖 CHYTRÉ AI NÁSTROJE & VALIDACE\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Centrum Formulářů & Chytrý Editor | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'news',
        title: 'Novinky & Systémové Aktualizace',
        content: '# Novinky & Systémové Aktualizace\n\n**Kategorie:** 🛠️ ADMINISTRACE & SYSTÉM\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Novinky & Systémové Aktualizace | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'synthesis-hub',
        title: 'Synthesis OS Rozcestník & Central Hub',
        content: '# Synthesis OS Rozcestník & Central Hub\n\n**Kategorie:** 🛠️ ADMINISTRACE & SYSTÉM\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Synthesis OS Rozcestník & Central Hub | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'ai-admin',
        title: 'Autonomní AI Admin & Moderátor',
        content: '# Autonomní AI Admin & Moderátor\n\n**Kategorie:** 🛠️ ADMINISTRACE & SYSTÉM\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Autonomní AI Admin & Moderátor | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'admin',
        title: 'Administrace & Systémový Monitoring',
        content: '# Administrace & Systémový Monitoring\n\n**Kategorie:** 🛠️ ADMINISTRACE & SYSTÉM\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Administrace & Systémový Monitoring | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'ai-context',
        title: 'AI Context & Strojový Index',
        content: '# AI Context & Strojový Index\n\n**Kategorie:** 🛠️ ADMINISTRACE & SYSTÉM\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'AI Context & Strojový Index | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'user-manual',
        title: 'Nápověda & Uživatelský manuál',
        content: '# Nápověda & Uživatelský manuál\n\n**Kategorie:** 🛠️ ADMINISTRACE & SYSTÉM\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Nápověda & Uživatelský manuál | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
      {
        slug: 'sitemap',
        title: 'Architektura & Vývoj Synthesis OS (Sitemap)',
        content: '# Architektura & Vývoj Synthesis OS (Sitemap)\n\n**Kategorie:** 🛠️ ADMINISTRACE & SYSTÉM\n\n---\n\n### 📥 Stránka je připravena pro budoucí obsah.\n\nVšechny technické cesty, oprávnění a navigační vazby byly úspěšně sestaveny. Tento modul je plně registrován v systému a čeká na napojení finálního obsahu v další fázi projektu.',
        published: true,
        seoTitle: 'Architektura & Vývoj Synthesis OS (Sitemap) | Táta má právo',
        seoDescription: 'Stránka je připravena pro budoucí obsah.',
      },
    ];

    for (const p of pagesToSeed) {
      if (p.slug === 'home' || p.slug === 'domu') {
        await prisma.page.upsert({
          where: { slug: p.slug },
          update: { content: p.content, title: p.title },
          create: p,
        });
      } else {
        await prisma.page.upsert({
          where: { slug: p.slug },
          update: {},
          create: p,
        });
      }
    }

    // Articles
    await prisma.article.upsert({
      where: { slug: 'stridava-pece-v-praxi' },
      update: {},
      create: {
        slug: 'stridava-pece-v-praxi',
        title: 'Střídavá péče v judikatuře Ústavního soudu',
        summary: 'Ústavní soud opakovaně potvrdil, že střídavá péče by měla být pravidlem, pokud jsou oba rodiče způsobilí dítě vychovávat.',
        content: 'Při rozhodování o opatrovnictví je prioritním hlediskem nejlepší zájem dítěte. Dle nálezů Ústavního soudu ČR (např. I. ÚS 2482/13) je střídavá péče výchozím modelem, ze kterého by měly obecné soudy vycházet, pokud oba rodiče projevují o dítě opravdový zájem a mají k jeho výchově odpovídající předpoklady.',
        published: true,
        categoryName: 'Judikatura',
        categoryId: catJudikatura.id,
      },
    });

    await prisma.article.upsert({
      where: { slug: 'jak-jednat-s-ospod' },
      update: {},
      create: {
        slug: 'jak-jednat-s-ospod',
        title: 'Jak efektivně komunikovat s OSPOD',
        summary: 'Orgán sociálně-právní ochrany dětí hraje u soudu klíčovou roli kolizního opatrovníka. Jak s ním jednat profesionálně?',
        content: '1. Vždy komunikujte věcně, písemně a slušně.\n2. Zdůrazňujte výhradně zájem dítěte, nikoli spory s bývalou partnerkou.\n3. Umožněte pracovníkům OSPOD nahlédnout do prostředí, ve kterém bude dítě pobývat.\n4. Záznamy ze schůzek si vyžadujte v písemné podobě.',
        published: true,
        categoryName: 'Praktické rady',
        categoryId: catRady.id,
      },
    });

    // FAQs
    await prisma.fAQ.createMany({
      data: [
        {
          question: 'Co dělat, když mi matka bezdůvodně odpírá styk s dítětem?',
          answer: 'Okamžitě zdokumentujte každý neuskutečněný styk (SMS, e-mail, svědectví, přítomnost na místě). Podejte návrh na vydání předběžného opatření a informujte OSPOD a příslušný okresní soud.',
          categoryName: 'Právní dotazy',
          order: 1,
          published: true,
        },
        {
          question: 'Jak se počítá výživné při střídavé péči?',
          answer: 'Při střídavé péči soud určuje výživné oběma rodičům podle jejich příjmů a rozsahu péče. Používají se doporučující tabulky Ministerstva spravedlnosti.',
          categoryName: 'Finance & Výživné',
          order: 2,
          published: true,
        },
        {
          question: 'Má otec stejná práva na informace o zdravotním stavu a škole?',
          answer: 'Ano. Pokud nebyl otec zbaven rodičovské odpovědnosti nebo mu nebyla omezená, má plné právo nahlížet do zdravotní dokumentace dítěte a komunikovat se školou.',
          categoryName: 'Rodičovská práva',
          order: 3,
          published: true,
        },
      ],
    });

    // Navigation Items
    await prisma.navigationItem.deleteMany({}); // clear any stale nav items
    
    const parents = NAVIGATION_ITEMS.filter((item) => !item.parentId);
    const children = NAVIGATION_ITEMS.filter((item) => item.parentId);

    for (const parent of parents) {
      await prisma.navigationItem.create({
        data: {
          id: parent.id,
          labelKey: parent.labelKey,
          url: parent.url,
          order: parent.order,
          target: parent.target || '_self',
          isExternal: parent.isExternal || false,
        },
      });
    }

    for (const child of children) {
      await prisma.navigationItem.create({
        data: {
          id: child.id,
          labelKey: child.labelKey,
          url: child.url,
          order: child.order,
          target: child.target || '_self',
          isExternal: child.isExternal || false,
          parentId: child.parentId,
        },
      });
    }

}

