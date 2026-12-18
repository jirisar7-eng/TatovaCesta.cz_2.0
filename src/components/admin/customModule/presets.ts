// Pre-built JSON templates for fast Schema-Driven creation
export const JSON_PRESETS = [
  {
    name: 'Krizový rozcestník (Hero + Alert + Grid + FAQ)',
    category: 'Krizová pomoc & Komunita',
    icon: 'ShieldAlert',
    json: {
      version: '1.0',
      title: 'Krizový rozcestník rychlé pomoci',
      description: 'Přehled okamžitých právních a psychologických kroků v náročné situaci.',
      sections: [
        {
          type: 'hero',
          title: 'Stali jste se obětí zamezování styku?',
          subtitle: 'Rychlý návod jak reagovat věcně, právně čistě a bez emocí.',
          badge: '🚨 První pomoc',
          badgeColor: 'rose',
          buttonText: 'Přejít do SOS Plánu',
          buttonLink: '/sos-plan'
        },
        {
          type: 'alert',
          variant: 'danger',
          title: 'Akutní zásada',
          description: 'Nikdy nepřistupujte na konflikty před dětmi. Vše zapisujte do deníku a zasílejte písemné výzvy.'
        },
        {
          type: 'grid',
          title: 'Doporučené kroky',
          columns: 3,
          items: [
            {
              title: '1. Písemná komunikace',
              description: 'Komunikujte pouze SMS nebo e-mailem, věcně a s návrhem konkrétních časů.',
              icon: 'FileText',
              badge: 'Příprava',
              badgeColor: 'blue'
            },
            {
              title: '2. Protokol OSPOD',
              description: 'Informujte OSPOD o překážkách v péči a vyžádejte si zprávu.',
              icon: 'Users',
              badge: 'Úřad',
              badgeColor: 'indigo'
            },
            {
              title: '3. Návrh na PO',
              description: 'Podávejte návrh na předběžné opatření do 7 dnů od zamezení.',
              icon: 'Scale',
              badge: 'Soud',
              badgeColor: 'emerald'
            }
          ]
        },
        {
          type: 'accordion',
          title: 'Časté krizové dotazy',
          items: [
            {
              question: 'Jak postupovat při nepředání dítěte z kroužku nebo školy?',
              answer: 'Informujte vedení školy o tom, že jste zákonný zástupce s plnými rodičovskými právy a doložte rodný list nebo rozsudek.'
            }
          ]
        }
      ]
    }
  },
  {
    name: 'Poradní modul s formulářem (Hero + FAQ + Formular)',
    category: 'Právní & Poradna',
    icon: 'HelpCircle',
    json: {
      version: '1.0',
      title: 'Poradna a konzultace',
      description: 'Získejte odpovědi na vaše dotazy od zkušených otců a právních poradců.',
      sections: [
        {
          type: 'hero',
          title: 'Bezplatná orientační poradna',
          subtitle: 'Pomáháme otcům zorientovat se v soudních procesech a opatrovnických řízeních.',
          badge: '👥 Komunitní podpora',
          badgeColor: 'blue'
        },
        {
          type: 'faq',
          title: 'Nejčastější dotazy do poradny',
          items: [
            {
              question: 'Kolik stojí první právní konzultace?',
              answer: 'Naše základní orientační poradna v komunitě je zdarma. Pro zastupování doporučujeme ověřené advokáty.'
            }
          ]
        },
        {
          type: 'form',
          title: 'Napište svůj dotaz do poradny',
          description: 'Vyplňte základní údaje pro věcné posouzení vašich možností.',
          submitLabel: 'Odeslat dotaz do poradny',
          submitMessage: 'Váš dotaz byl zaznamenán. Poradce se ozve co nejdříve.',
          fields: [
            { name: 'name', label: 'Jméno a příjmení', type: 'text', required: true, placeholder: 'Jan Novák' },
            { name: 'email', label: 'E-mailový kontakt', type: 'email', required: true, placeholder: 'jan@example.com' },
            { name: 'topic', label: 'Téma dotazu', type: 'select', required: true, options: ['Střídavá péče', 'Výživné', 'OSPOD', 'Předběžné opatření'] },
            { name: 'message', label: 'Popis vaší situace', type: 'textarea', required: true, placeholder: 'Stručně popište situaci...' }
          ]
        }
      ]
    }
  },
  {
    name: 'Přehled statistik & Čísel (Hero + Stats + Callout)',
    category: 'Soudy & Judikatura',
    icon: 'Scale',
    json: {
      version: '1.0',
      title: 'Statistiky opatrovnické justice v ČR',
      description: 'Data a fakta o rozhodování soudů o péči o děti.',
      sections: [
        {
          type: 'hero',
          title: 'Data o rovnoprávném rodičovství',
          subtitle: 'Prohlédněte si aktuální fakta o svěřování dětí do péče.',
          badge: '📊 Fakta a data',
          badgeColor: 'indigo'
        },
        {
          type: 'stats',
          title: 'Klíčové ukazatele péče',
          items: [
            { value: '88%', label: 'Případů střídavé péče funguje stabilně', subtitle: 'Při včasné dohodě rodičů' },
            { value: '14 dní', label: 'Průměrná lhůta na rozhodnutí OSPOD', subtitle: 'U akutních podnětů' },
            { value: '2 400+', label: 'Zapojených otců v komunitě', subtitle: 'Společně za spravedlivou péči' }
          ]
        },
        {
          type: 'callout',
          variant: 'info',
          title: 'Věděli jste, že?',
          description: 'Ústavní soud opakovaně potvrdil, že svěření dítěte do výlučné péče jednoho rodiče má být až krajním řešením.'
        }
      ]
    }
  }
];
