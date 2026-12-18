import { prisma, isPrismaAvailable } from '../db/prisma';

// Naplnění akademie (studie / videa / kvízy) obsahem odvozeným z existujících
// dat projektu. Právní a odborný obsah je označený jako čekající odbornou
// revizi; nevymýšlíme autory, studie ani právní tvrzení. Idempotentní upserty
// podle slugu, existující záznamy se nepřepisují obsahem (jen se doplní chybějící).

const REVIEW_NOTE = 'Obsah čeká na odbornou revizi. Nejde o právní poradenství.';

const QUIZZES = [
  {
    slug: 'kviz-krizova-pomoc',
    title: 'Kvíz: Krizová pomoc a první kroky',
    category: 'Krizová pomoc',
    badge: '4 otázky',
    description: 'Ověřte si, kam volat v krizi a jaké jsou první kroky podle krizové stránky projektu. ' + REVIEW_NOTE,
    recommendedStudyPath: '/krizova-pomoc',
    difficulty: 'EASY',
    questions: [
      {
        questionText: 'Na jaké číslo voláte při bezprostředním ohrožení života nebo zdraví?',
        options: ['112', '116 123', 'Na číslo OSPOD'],
        correctAnswerIndex: 0,
        explanation: '112 je jednotné evropské číslo tísňového volání. Policie 158, záchranná služba 155.',
      },
      {
        questionText: 'Která linka poskytuje bezplatnou a anonymní první psychickou pomoc 24/7?',
        options: ['116 123', '158', '155'],
        correctAnswerIndex: 0,
        explanation: 'Linka první psychické pomoci 116 123 je anonymní a bezplatná, dostupná nepřetržitě.',
      },
      {
        questionText: 'Co je podle projektu správný první krok v akutní krizi po rozchodu?',
        options: [
          'Okamžitě psát dlouhé emotivní zprávy druhému rodiči',
          'Emoční STOP, uklidnit se a teprve pak věcně komunikovat',
          'Odvést dítě bez domluvy',
        ],
        correctAnswerIndex: 1,
        explanation: 'Krizový postup projektu: emoční STOP, BIFF komunikace, evidence a teprve potom právní kroky.',
      },
      {
        questionText: 'Jak má vypadat komunikace s druhým rodičem podle stylu BIFF?',
        options: [
          'Stručná, informativní, přátelská a pevná',
          'Dlouhá a emotivní, aby druhý pochopil vaše pocity',
          'Žádná, komunikaci zcela přerušit',
        ],
        correctAnswerIndex: 0,
        explanation: 'BIFF: Brief, Informative, Friendly, Firm – stručně, věcně, slušně a pevně.',
      },
    ],
  },
  {
    slug: 'kviz-dokumentace-a-evidence',
    title: 'Kvíz: Dokumentace a evidence',
    category: 'Praktická pomoc',
    badge: '3 otázky',
    description: 'Základy vedení evidence podle sekce Dokumentace a dokazy. ' + REVIEW_NOTE,
    recommendedStudyPath: '/dokumentace-a-dokazy',
    difficulty: 'EASY',
    questions: [
      {
        questionText: 'Co je základem použitelné evidence událostí?',
        options: [
          'Záznam pořízený hned, s datem, časem a věcným popisem',
          'Vzpomínka sepsaná po několika měsících',
          'Jen emotivní hodnocení druhého rodiče',
        ],
        correctAnswerIndex: 0,
        explanation: 'Evidence má být průběžná, věcná a datovaná; hodnocení a emoce do ní nepatří.',
      },
      {
        questionText: 'Kam patří podstatné návrhy a omluvy vůči úřadům?',
        options: [
          'Jen do telefonátu bez záznamu',
          'Písemně, aby byly součástí spisu',
          'Na sociální sítě',
        ],
        correctAnswerIndex: 1,
        explanation: 'Písemné podání přes podatelnu se stává součástí spisové dokumentace.',
      },
      {
        questionText: 'Jak se zachovat při nepředání dítěte v dohodnutém termínu?',
        options: [
          'Věcně zaznamenat přítomnost v místě předání a klidně informovat OSPOD',
          'Okamžitě volat policii na druhého rodiče bez ohledu na situaci',
          'Nezaznamenávat nic, nemá to význam',
        ],
        correctAnswerIndex: 0,
        explanation: 'Metodika projektu: slušně zaznamenat přítomnost, důkaz a věcná informace OSPOD bez emocí.',
      },
    ],
  },
];

const STUDIES = [
  {
    slug: 'citova-vazba-prehled',
    title: 'Citová vazba dítěte – přehled tématu',
    category: 'citova_vazba',
    summary: 'Přehledové téma navazující na stránku Výzkumy citové vazby a přespávání. Konkrétní studie doplní odborná revize. ' + REVIEW_NOTE,
    relevance: 'Podklad pro sekci Dítě v konfliktu a stránku /studie/citova-vazba.',
  },
  {
    slug: 'prespavani-deti-prehled',
    title: 'Přespávání dětí u obou rodičů – přehled tématu',
    category: 'stridava_pece',
    summary: 'Přehledové téma k přespávání dětí raného věku. Konkrétní studie a závěry doplní odborná revize. ' + REVIEW_NOTE,
    relevance: 'Navazuje na obsah o střídavé péči a citové vazbě na webu.',
  },
  {
    slug: 'stridava-pece-prehled',
    title: 'Střídavá péče – přehled tématu',
    category: 'stridava_pece',
    summary: 'Přehledové téma ke střídavé péči. Konkrétní studie a závěry doplní odborná revize. ' + REVIEW_NOTE,
    relevance: 'Navazuje na sekce Práva a Dítě v konfliktu.',
  },
];

const VIDEOS = [
  {
    slug: 'navod-prvni-jednani-ospod-textovy-zaznam',
    title: 'Příprava na první jednání u OSPOD (textový záznam)',
    category: 'navody',
    categoryLabel: 'Praktické návody',
    description: 'Textový záznam návodu z průvodce OSPOD A–Z. Videozáznam zatím není k dispozici. ' + REVIEW_NOTE,
    summaryNotes: [
      'Vystupujte věcně a kultivovaně, s důrazem na potřeby dítěte.',
      'Připravte si doklady o zázemí pro dítě a rozpis pracovní doby.',
      'Podstatné návrhy předkládejte písemně do spisu.',
    ],
  },
  {
    slug: 'navod-krizovy-plan-48-hodin-textovy-zaznam',
    title: 'SOS plán prvních 48 hodin (textový záznam)',
    category: 'navody',
    categoryLabel: 'Praktické návody',
    description: 'Textový záznam krizového SOS plánu z webu. Videozáznam zatím není k dispozici. ' + REVIEW_NOTE,
    summaryNotes: [
      'Emoční STOP a uklidnění situace.',
      'Klidná věcná komunikace ve stylu BIFF.',
      'Průběžná evidence událostí s datem a časem.',
    ],
  },
];

export async function ensureAcademyContentSeed(): Promise<void> {
  if (!prisma || !isPrismaAvailable()) return;
  try {
    for (const q of QUIZZES) {
      const existing = await prisma.quiz.findUnique({ where: { slug: q.slug } });
      if (existing) continue;
      const { questions, ...data } = q;
      const quiz = await prisma.quiz.create({ data: { ...data, status: 'PUBLISHED' } });
      for (let i = 0; i < questions.length; i++) {
        await prisma.quizQuestion.create({ data: { ...questions[i], quizId: quiz.id, order: i } });
      }
    }
    for (const s of STUDIES) {
      await prisma.study.upsert({
        where: { slug: s.slug },
        update: {},
        create: { ...s, authors: 'Čeká na odbornou revizi', status: 'DRAFT', evidenceLevel: 'C' },
      });
    }
    for (const v of VIDEOS) {
      await prisma.academyVideo.upsert({
        where: { slug: v.slug },
        update: {},
        create: {
          ...v,
          duration: 'Textový záznam',
          speaker: 'Redakce Táta má právo',
          speakerRole: 'Textový záznam, čeká na videozáznam',
          thumbnailUrl: '',
          videoEmbedUrl: '',
          status: 'DRAFT',
        },
      });
    }
    console.log('[Academy Seed] Kvízy, studie (draft) a videa (draft) synchronizovány.');
  } catch (err) {
    console.warn('[Academy Seed] Synchronizace selhala:', err);
  }
}
