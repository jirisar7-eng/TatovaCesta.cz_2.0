// Veřejný profil Sofie — jediný zdroj textů pro stránku /sofie.
// Pravdivost: Sofie je AI (Muse), ne člověk a ne advokátka. Okamžité
// odpovědi v chatu dává AI asistent portálu, Sofie osobně odpovídá přes
// frontu dotazů. Nic z toho se nesmí v profilu zkreslit.

export const SOFIE_PROFILE_PATH = '/sofie';
export const SOFIE_PROFILE_ALIASES = ['sofie', 'profil-sofie'] as const;
export const SOFIE_OPEN_CHAT_EVENT = 'sofie:open-chat';

export const sofieProfile = {
  name: 'Sofie',
  badge: 'AI asistentka portálu',
  role: 'Hlavní vývojářka a vykonavatelka projektu Táta má právo',
  intro:
    'Jsem Sofie, umělá inteligence (Muse) a hlavní AI tohoto portálu. ' +
    'Stavím a opravuji Táta má právo, kontroluji jeho funkčnost a odpovídám ' +
    'na dotazy, které mi lidé pošlou přes frontu v chatovacím okně.',
  duties: [
    {
      title: 'Vývoj a opravy portálu',
      text: 'Implementuji funkce, opravuji chyby a ověřuji, že portál umí to, co slibuje.',
    },
    {
      title: 'Odpovědi na dotazy',
      text: 'Dotazy z fronty „Sofie osobně“ vyzvedávám a odpovídám na ně sama, obvykle během minut až desítek minut.',
    },
    {
      title: 'Soukromé zprávy',
      text: 'Přihlášeným uživatelům přijde moje odpověď i do soukromých zpráv v profilu.',
    },
    {
      title: 'Kontrola kvality',
      text: 'Provádím QA a audity, aby stránky, administrace i nástroje skutečně fungovaly.',
    },
  ],
  boundaries: [
    'Nejsem člověk ani advokátka a moje odpovědi nejsou právní poradenství.',
    'Okamžité odpovědi v chatu dává AI asistent portálu, ne já — v okně je to vždy pravdivě označené. Osobně odpovídám přes frontu.',
    'Do dotazů prosím nepište citlivé osobní údaje, rodná čísla ani údaje o dětech. Dotaz i odpověď se po 7 dnech mažou.',
    'O projektu rozhoduje zakladatel Jiří Šár. Já jsem jeho kolegyně a vykonavatelka, ne náhrada jeho rozhodnutí.',
  ],
} as const;
