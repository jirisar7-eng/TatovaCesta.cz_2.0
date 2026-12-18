import { prisma, isPrismaAvailable } from '../db/prisma';
import { DEFAULT_HOMEPAGE_PUCK_DATA } from '../puck/defaultPageData';
import { DEFAULT_WIKI_TERMS } from '../data/wikiSeed';
import { DEFAULT_LEGAL_GUIDES } from '../data/legalGuidesSeed';
import { DEFAULT_ACADEMY_VIDEOS } from '../data/videosSeed';
import { DEFAULT_QUIZZES } from '../data/quizzesSeed';
import { DEFAULT_MEMENTO_CASES } from '../data/mementoSeed';
import {
  User, TextItem, ThemeSetting, Module, Page, PageSection, Category, Article,
  Faq, NavItem, MediaItem, ComplianceDoc, UserConsent, AuditLog, Setting,
  UserCase, UserChild, UserCalendarEvent, UserNote, UserDocument, Study,
  StateStatistic, CourtCase, Partner, PartnerType, ForumThread, ForumPost, CustomModule,
  Subjekt, Review, ClientCase, CaseParticipant, CaseChild, CaseEvent,
  CaseDeadline, CaseTask, CaseNote, CaseDocument, CaseEvidence,
  CaseCommunication, CareArrangement, CaseSubmissionDraft,
  CaseSubmissionDraftVersion, WikiTerm, LegalGuide, AcademyVideo, Quiz,
  MementoCase, AnalyticsEvent, AnalyticsSetting, SubjectVerifiedProfileDto,
  SubjectInformationSourceDto,
} from '../types';
import { defaultOspodSubjekty, defaultNonOspodSubjekty } from './dbStore/subjekty';
import { defaultTextItems } from './dbStore/texts';
import { defaultThemeSettings, defaultModules } from './dbStore/themesModules';
import { defaultUsers, defaultCategories, defaultPageSections } from './dbStore/usersSections';
import { defaultPages } from './dbStore/pages';
import { defaultArticles } from './dbStore/articles';
import { defaultFaqs, defaultNavItems, defaultComplianceDocs, defaultSettings, defaultAuditLogs, defaultMediaItems } from './dbStore/miscContent';
import { defaultUserCases, defaultUserChildren, defaultUserEvents, defaultUserNotes, defaultUserDocuments } from './dbStore/userData';
import { defaultStudies } from './dbStore/studies';
import { defaultStateStatistics, defaultCourtCases } from './dbStore/statisticsCourt';

// In-Memory Database Store for Seamless Local Fallback
class MemoryStore {
  texts: TextItem[] = [...defaultTextItems];
  themes: ThemeSetting[] = [...defaultThemeSettings];
  modules: Module[] = [...defaultModules];
  users: User[] = [...defaultUsers];
  categories: Category[] = [...defaultCategories];
  pageSections: PageSection[] = [...defaultPageSections];
  pages: Page[] = [...defaultPages];

  constructor() {
    this.pages = this.pages.map((p) => {
      if (p.slug === 'home' || p.slug === 'domu') {
        return {
          ...p,
          content: DEFAULT_HOMEPAGE_PUCK_DATA as any,
        };
      }

      let isPuck = false;
      let rawObj: any = p.content;
      if (typeof p.content === 'string') {
        try {
          rawObj = JSON.parse(p.content);
          if (rawObj && typeof rawObj === 'object' && Array.isArray(rawObj.content)) {
            isPuck = true;
          }
        } catch (e) {
          isPuck = false;
        }
      } else if (p.content && typeof p.content === 'object' && Array.isArray((p.content as any).content)) {
        isPuck = true;
      }

      if (isPuck) {
        return p;
      }

      const text = typeof p.content === 'string' ? p.content : JSON.stringify(p.content);
      const cleanText = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() || `Obsah stránky ${p.title}.`;
      const puckData = {
        content: [
          {
            type: 'HeroBlock',
            props: {
              id: `hero-${p.slug}`,
              title: p.title || 'Název stránky',
              description: cleanText.length > 200 ? cleanText.substring(0, 200) + '...' : cleanText,
              buttonText: 'Zobrazit více',
              buttonUrl: `#${p.slug}`,
            },
          },
          {
            type: 'TextBlock',
            props: {
              id: `text-${p.slug}`,
              text: text,
              align: 'left',
            },
          },
        ],
        root: { props: { title: p.title || 'Stránka' } },
      };

      return {
        ...p,
        content: puckData as any,
      };
    });
  }
  articles: Article[] = [...defaultArticles];
  faqs: Faq[] = [...defaultFaqs];
  navItems: NavItem[] = [...defaultNavItems];
  mediaItems: MediaItem[] = [...defaultMediaItems];
  complianceDocs: ComplianceDoc[] = [...defaultComplianceDocs];
  userConsents: UserConsent[] = [];
  auditLogs: AuditLog[] = [...defaultAuditLogs];
  auditDocuments: any[] = [];
  auditShares: any[] = [];
  settings: Setting[] = [...defaultSettings];
  userCases: UserCase[] = [...defaultUserCases];
  userChildren: UserChild[] = [...defaultUserChildren];
  userEvents: UserCalendarEvent[] = [...defaultUserEvents];
  userNotes: UserNote[] = [...defaultUserNotes];
  userDocuments: UserDocument[] = [...defaultUserDocuments];
  accounts: any[] = [];
  passkeys: any[] = [];
  submissionDrafts: CaseSubmissionDraft[] = [];
  submissionDraftVersions: CaseSubmissionDraftVersion[] = [];

  // Osobní klientská složka otce (Client cases & sub-entities)
  cases: ClientCase[] = [
    {
      id: 'case-demo-1',
      ownerId: 'user-1',
      title: 'Opatrovnická složka - Jan Novák',
      caseNumber: '12 P 45/2026',
      court: 'Obvodní soud pro Prahu 4',
      caseType: 'OPATROVNICKE',
      status: 'ACTIVE',
      description: 'Řízení o úpravě péče a výživy k nezl. synovi Jakubovi Novákovi. Návrh na střídavou péči v intervalu 7/7.',
      currentCareType: 'STRIDAVA',
      createdAt: '2026-01-10T10:00:00.000Z',
      updatedAt: '2026-03-01T14:30:00.000Z',
    },
    {
      id: 'case-demo-2',
      ownerId: 'user-2',
      title: 'Opatrovnická složka - Petr Svoboda',
      caseNumber: '34 Nc 120/2025',
      court: 'Městský soud v Brně',
      caseType: 'OPATROVNICKE',
      status: 'ACTIVE',
      description: 'Řízení o rozšíření styku a stanovení střídavé péče.',
      currentCareType: 'STRIDAVA',
      createdAt: '2026-01-15T09:00:00.000Z',
      updatedAt: '2026-02-28T11:20:00.000Z',
    },
  ];

  caseParticipants: CaseParticipant[] = [
    {
      id: 'part-1',
      caseId: 'case-demo-1',
      name: 'Jan Novák',
      role: 'OTEC',
      email: 'jan.novak@tatamapravo.cz',
      phone: '+420 777 123 456',
      address: 'Pod lipami 12, Praha 4',
      institution: 'Otec',
      notes: 'Plně připravený domov, samostatný pokoj pro dítě.',
      createdAt: '2026-01-10T10:00:00.000Z',
      updatedAt: '2026-01-10T10:00:00.000Z',
    },
    {
      id: 'part-2',
      caseId: 'case-demo-1',
      name: 'Mgr. Eva Nováková',
      role: 'MATKA',
      email: 'eva.novakova@email.cz',
      phone: '+420 777 654 321',
      address: 'Slunečná 8, Praha 4',
      institution: 'Matka',
      notes: 'Zastoupena advokátkou JUDr. Dvořákovou.',
      createdAt: '2026-01-10T10:00:00.000Z',
      updatedAt: '2026-01-10T10:00:00.000Z',
    },
    {
      id: 'part-3',
      caseId: 'case-demo-1',
      name: 'Bc. Martina Veselá',
      role: 'OSPOD',
      email: 'm.vesela@praha4.cz',
      phone: '+420 261 197 111',
      address: 'Antala Staška 2059/80b, Praha 4',
      institution: 'ÚMČ Praha 4, Odbor sociálních věcí a zdravotnictví',
      notes: 'Kolizní opatrovník nezletilého.',
      createdAt: '2026-01-10T10:00:00.000Z',
      updatedAt: '2026-01-10T10:00:00.000Z',
    },
  ];

  caseChildren: CaseChild[] = [
    {
      id: 'child-1',
      caseId: 'case-demo-1',
      firstName: 'Jakub',
      lastName: 'Novák',
      dateOfBirth: '2019-06-15',
      birthNumber: '190615/1234',
      schoolName: 'ZŠ Filosofská, Praha 4 (1. třída)',
      pediatrician: 'MUDr. Helena Malá, Poliklinika Budějovická',
      notes: 'Velmi dobrý vztah s otcem i matkou. Rád staví Lego a plave.',
      createdAt: '2026-01-10T10:00:00.000Z',
      updatedAt: '2026-01-10T10:00:00.000Z',
    },
  ];

  caseEvents: CaseEvent[] = [
    {
      id: 'event-1',
      caseId: 'case-demo-1',
      createdBy: 'user-1',
      title: 'Jednání na OSPOD Praha 4',
      description: 'Pohovor s kolizním opatrovníkem Bc. Veselou k návrhu úpravy péče.',
      category: 'OSPOD',
      eventDate: '2026-03-20T09:00:00.000Z',
      endDate: '2026-03-20T10:30:00.000Z',
      location: 'ÚMČ Praha 4, Antala Staška, kancelář 312',
      createdAt: '2026-02-15T10:00:00.000Z',
      updatedAt: '2026-02-15T10:00:00.000Z',
    },
    {
      id: 'event-2',
      caseId: 'case-demo-1',
      createdBy: 'user-1',
      title: 'Předání Jakuba do péče otce',
      description: 'Pravidelné páteční předání u školy.',
      category: 'CHILD_HANDOVER',
      eventDate: '2026-03-27T15:00:00.000Z',
      endDate: '2026-03-27T15:30:00.000Z',
      location: 'Před ZŠ Filosofská',
      createdAt: '2026-02-20T10:00:00.000Z',
      updatedAt: '2026-02-20T10:00:00.000Z',
    },
    {
      id: 'event-3',
      caseId: 'case-demo-1',
      createdBy: 'user-1',
      title: 'Soudní jednání - Obvodní soud pro Prahu 4',
      description: 'Hlavní líčení ve věci péče a výživy. Místnost č. 104, přízemí.',
      category: 'COURT',
      eventDate: '2026-04-15T10:00:00.000Z',
      endDate: '2026-04-15T12:00:00.000Z',
      location: '28. pluku 1533/29b, Praha 10',
      createdAt: '2026-02-25T11:00:00.000Z',
      updatedAt: '2026-02-25T11:00:00.000Z',
    },
  ];

  caseDeadlines: CaseDeadline[] = [
    {
      id: 'dead-1',
      caseId: 'case-demo-1',
      createdBy: 'user-1',
      title: 'Doplnění vyjádření k návrhu protistrany',
      description: 'Lhůta 15 dnů od doručení výzvy soudu pro zaslání vyjádření.',
      dueDate: '2026-03-25T23:59:59.000Z',
      type: 'COURT',
      isCompleted: false,
      priority: 'URGENT',
      createdAt: '2026-03-01T10:00:00.000Z',
      updatedAt: '2026-03-01T10:00:00.000Z',
    },
    {
      id: 'dead-2',
      caseId: 'case-demo-1',
      createdBy: 'user-1',
      title: 'Úhrada poplatku za vyžádání lékařské zprávy',
      description: 'Zaslat potvrzení o platbě pediatrovi.',
      dueDate: '2026-03-18T12:00:00.000Z',
      type: 'PAYMENT',
      isCompleted: true,
      priority: 'MEDIUM',
      createdAt: '2026-02-28T09:00:00.000Z',
      updatedAt: '2026-03-05T14:00:00.000Z',
    },
  ];

  caseTasks: CaseTask[] = [
    {
      id: 'task-1',
      caseId: 'case-demo-1',
      createdBy: 'user-1',
      title: 'Připravit doklady o příjmech za poslední rok',
      description: 'Daňové přiznání za rok 2025, potvrzení od zaměstnavatele a výpisy z bankovního účtu.',
      dueDate: '2026-03-22T18:00:00.000Z',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      createdAt: '2026-03-01T10:00:00.000Z',
      updatedAt: '2026-03-02T12:00:00.000Z',
    },
    {
      id: 'task-2',
      caseId: 'case-demo-1',
      createdBy: 'user-1',
      title: 'Sestavit kalendář kroužků a rozvrhu Jakuba',
      description: 'Zaznamenat časy plavání (úterý) a angličtiny (čtvrtek).',
      dueDate: '2026-03-19T20:00:00.000Z',
      priority: 'MEDIUM',
      status: 'TODO',
      createdAt: '2026-03-03T11:00:00.000Z',
      updatedAt: '2026-03-03T11:00:00.000Z',
    },
  ];

  caseNotes: CaseNote[] = [
    {
      id: 'note-1',
      caseId: 'case-demo-1',
      createdBy: 'user-1',
      title: 'Poznatky ze schůzky s advokátem',
      content: 'Advokát doporučuje klást důraz na stabilní režim dítěte, vzdálenost školky/školy a dodržování principu rovné péče podle nálezu ÚS I. ÚS 2482/13.',
      category: 'LEGAL_STRATEGY',
      visibility: 'PRIVATE',
      createdAt: '2026-02-18T16:00:00.000Z',
      updatedAt: '2026-02-18T16:00:00.000Z',
    },
  ];

  caseDocuments: CaseDocument[] = [
    {
      id: 'doc-1',
      caseId: 'case-demo-1',
      uploadedBy: 'user-1',
      name: 'Navrh_na_stridavou_peci_2026.pdf',
      category: 'COURT',
      fileUrl: '/documents/navrh_na_stridavou_peci_2026.pdf',
      s3Bucket: 'tatovacesta-vault',
      s3ObjectKey: 'cases/case-demo-1/navrh_na_stridavou_peci_2026.pdf',
      fileType: 'pdf',
      mimeType: 'application/pdf',
      size: 420000,
      fileHash: 'sha256:7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069',
      storageProvider: 'MinIO',
      scanStatus: 'CLEAN',
      notes: 'Finální podání doručené soudu dne 12.01.2026.',
      createdAt: '2026-01-12T14:20:00.000Z',
      updatedAt: '2026-01-12T14:20:00.000Z',
    },
  ];

  caseEvidence: CaseEvidence[] = [
    {
      id: 'evi-1',
      caseId: 'case-demo-1',
      createdBy: 'user-1',
      title: 'E-mailová komunikace o kroužcích',
      description: 'Důkaz o aktivním zapojení otce do volnočasových aktivit a úhrady nákladů.',
      date: '2026-02-10T10:00:00.000Z',
      type: 'EMAIL',
      documentId: 'doc-1',
      relevance: 'Prokazuje plnohodnotnou péči a zajištění zájmové činnosti dítěte.',
      createdAt: '2026-02-10T10:00:00.000Z',
      updatedAt: '2026-02-10T10:00:00.000Z',
    },
  ];

  caseCommunications: CaseCommunication[] = [
    {
      id: 'comm-1',
      caseId: 'case-demo-1',
      createdBy: 'user-1',
      participantName: 'Mgr. Eva Nováková (Matka)',
      channel: 'EMAIL',
      date: '2026-03-02T14:15:00.000Z',
      summary: 'Dohoda o termínu lékařské prohlídky u zubaře a rozdělení jarních prázdnin.',
      tone: 'BIFF_COMPLIANT',
      createdAt: '2026-03-02T14:15:00.000Z',
      updatedAt: '2026-03-02T14:15:00.000Z',
    },
  ];

  careArrangements: CareArrangement[] = [
    {
      id: 'care-1',
      caseId: 'case-demo-1',
      title: 'Střídavá péče 7/7 (Týden / Týden)',
      type: 'STRIDAVA',
      intervalDays: 7,
      handoverDay: 'Pátek 15:30',
      handoverLocation: 'Před školou / bydlištěm',
      childSupportAmount: 0,
      notes: 'Rovnoměrné střídání po týdnu v pátek odpoledne.',
      validFrom: '2026-01-01T00:00:00.000Z',
      createdAt: '2026-01-10T10:00:00.000Z',
      updatedAt: '2026-01-10T10:00:00.000Z',
    },
  ];

  studies: Study[] = [...defaultStudies];
  stateStatistics: StateStatistic[] = [...defaultStateStatistics];
  courtCases: CourtCase[] = [...defaultCourtCases];
  laws: any[] = [
    {
      id: 'law-89-2012',
      code: '89/2012',
      title: 'Zákon č. 89/2012 Sb., občanský zákoník',
      content: JSON.stringify({ summary: 'Občanský zákoník upravuje osobnostní práva, rodinné právo, opatrovnictví a věcná práva.' }),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'law-359-1999',
      code: '359/1999',
      title: 'Zákon č. 359/1999 Sb., o sociálně-právní ochraně dětí (zOSPOD)',
      content: JSON.stringify({ summary: 'Zákon o sociálně-právní ochraně dětí upravuje ochranu práv dětí, OSPOD a pěstounskou péči.' }),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  partners: Partner[] = [
    {
      id: 'partner-1',
      name: 'ALGOTECH a.s.',
      description: 'Společnost ALGOTECH a.s. se stala třetím klíčovým sponzorem projektu a poskytla bezplatný vysokovýkonný Cloud VPS server pro spolehlivý chod backendových mikroslužeb, databází a AI asistentů.',
      logoUrl: null,
      websiteUrl: 'https://www.algotech.cz',
      type: PartnerType.SPONSOR,
      order: 1,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'partner-2',
      name: 'VEDOS Internet, a.s.',
      description: 'Společnost VEDOS Internet, a.s. poskytla projektu „Táta má právo“ bezplatnou technologickou podporu a profesionální webhosting NoLimit pro rychlý, bezpečný a stabilní chod.',
      logoUrl: null,
      websiteUrl: 'https://www.vedos.cz',
      type: PartnerType.SPONSOR,
      order: 2,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'partner-3',
      name: 'FORPSI (Internet CZ, a.s.)',
      description: 'Společnost FORPSI (Internet CZ, a.s.) se stala oficiálním sponzorem doménové infrastruktury a věnovala bezplatnou registraci domény tatovacesta.cz pro náš projekt.',
      logoUrl: null,
      websiteUrl: 'https://www.forpsi.com',
      type: PartnerType.PARTNER,
      order: 3,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  forumThreads: ForumThread[] = [];
  forumPosts: ForumPost[] = [];

  customModules: CustomModule[] = [
    {
      id: 'cm-1',
      slug: 'krizovy-rozcestnik-modul',
      title: 'Krizový rozcestník pro otce',
      category: 'Krizová pomoc & Komunita',
      icon: 'ShieldAlert',
      showInMenu: true,
      isActive: true,
      contentJson: JSON.stringify({
        version: '1.0',
        title: 'Krizový rozcestník první pomoci',
        description: 'Schema-Driven modul poskytující okamžitý přehled kroků v akutní krizové situaci.',
        sections: [
          {
            type: 'hero',
            title: 'Akutní krizový rozcestník',
            subtitle: 'Stali jste se obětí popírání rodičovských práv nebo náhlé krizové situace?',
            badge: '🚨 První pomoc 24/7',
            badgeColor: 'rose',
            buttonText: 'Otevřít SOS Plán',
            buttonLink: '/sos-plan'
          },
          {
            type: 'alert',
            variant: 'danger',
            title: 'Důležité upozornění pro krizové chvíle',
            description: 'Zachovejte klid. Nikdy neustupujte do agresivního jednání, vše dokumentujte písemně a komunikujte výhradně věcně.'
          },
          {
            type: 'grid',
            title: 'Klíčové kroky první pomoci',
            columns: 3,
            items: [
              {
                title: '1. Písemná výzva',
                description: 'Zašlete druhému rodiči slušnou, jasnou písemnou výzvu s návrhem termínů péče.',
                icon: 'FileText',
                badge: 'Právní krok',
                badgeColor: 'blue'
              },
              {
                title: '2. Kontaktování OSPOD',
                description: 'Informujte OSPOD o překážkách v kontaktu a požádejte o součinnost a záznam.',
                icon: 'Users',
                badge: 'Úřední krok',
                badgeColor: 'indigo'
              },
              {
                title: '3. Návrh na předběžné opatření',
                description: 'V případě kompletního zamezení styku podej do 7 dnů návrh na PO u příslušného soudu.',
                icon: 'Scale',
                badge: 'Soudní krok',
                badgeColor: 'emerald'
              }
            ]
          },
          {
            type: 'accordion',
            title: 'Nejčastější krizové otázky',
            items: [
              {
                question: 'Co dělám, když matka bez důvodu odmítá předat dítě?',
                answer: 'Trvejte na písemném potvrzení doručení výzvy. Nahlaste incident na OSPOD a zajistěte si svědectví nebo záznam bez vyvolání konfliktu.'
              },
              {
                question: 'Mám volat Policii ČR při nepředání dítěte?',
                answer: 'Pokud máte pravomocný rozsudek nebo předběžné opatření, Policie ČR může sepsat úřední záznam, který slouží jako důkaz pro výkon rozhodnutí.'
              }
            ]
          }
        ]
      })
    }
  ];

  subjekty: Subjekt[] = [...defaultOspodSubjekty, ...defaultNonOspodSubjekty];

  reviews: Review[] = [
    {
      id: 'rev-1',
      subjektId: 'subj-1',
      userId: 'usr-1',
      rating: 5,
      supportSharedCare: 5,
      professionalism: 4,
      speedAndDeadlines: 4,
      status: 'APPROVED',
      comment: 'Soudkyně rozhodovala věcně a přihlédla k zájmu dítěte i k námitkám ohledně zamezování styku.',
      isAnonymous: true,
      createdAt: new Date('2025-02-01'),
    },
    {
      id: 'rev-2',
      subjektId: 'subj-2',
      userId: 'usr-2',
      rating: 2,
      supportSharedCare: 1,
      professionalism: 3,
      speedAndDeadlines: 2,
      status: 'APPROVED',
      comment: 'Při jednání byla patrná předpojatost vůči otci. Trvalo 3 měsíce než svolali první jednání.',
      isAnonymous: true,
      createdAt: new Date('2025-02-05'),
    },
    {
      id: 'rev-3',
      subjektId: 'subj-3',
      userId: 'usr-3',
      rating: 5,
      supportSharedCare: 5,
      professionalism: 5,
      speedAndDeadlines: 4,
      status: 'APPROVED',
      comment: 'Vynikající znalecký posudek. Pan doktor objektivně zhodnotil vazbu dětí na oba rodiče.',
      isAnonymous: false,
      createdAt: new Date('2025-02-12'),
    },
    {
      id: 'rev-4',
      subjektId: 'subj-4',
      userId: 'usr-4',
      rating: 5,
      supportSharedCare: 5,
      professionalism: 5,
      speedAndDeadlines: 5,
      status: 'APPROVED',
      comment: 'JUDr. Dvořák pomohl dosáhnout rovnocenné střídavé péče. Velký profesionál v rodinném právu.',
      isAnonymous: true,
      createdAt: new Date('2025-02-18'),
    }
  ];

  wikiTerms: WikiTerm[] = [...DEFAULT_WIKI_TERMS];
  legalGuides: LegalGuide[] = [...DEFAULT_LEGAL_GUIDES];
  academyVideos: AcademyVideo[] = [...DEFAULT_ACADEMY_VIDEOS];
  quizzes: Quiz[] = [...DEFAULT_QUIZZES];
  mementoCases: MementoCase[] = [...DEFAULT_MEMENTO_CASES];

  analyticsEvents: AnalyticsEvent[] = [
    {
      id: 'evt-seed-1',
      timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      sessionId: 'sess-seed-anon-1',
      userId: null,
      eventType: 'page_view',
      route: '/',
      featureId: null,
      metadata: {},
      isAnonymous: true,
      createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    },
    {
      id: 'evt-seed-2',
      timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
      sessionId: 'sess-seed-anon-2',
      userId: null,
      eventType: 'feature_open',
      route: '/kalkulacka-vyzivneho',
      featureId: 'alimony_calculator',
      metadata: {},
      isAnonymous: true,
      createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    },
    {
      id: 'evt-seed-3',
      timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      sessionId: 'sess-seed-anon-2',
      userId: null,
      eventType: 'feature_complete',
      route: '/kalkulacka-vyzivneho',
      featureId: 'alimony_calculator',
      metadata: { durationSeconds: 120 },
      isAnonymous: true,
      createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    },
    {
      id: 'evt-seed-4',
      timestamp: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
      sessionId: 'sess-seed-auth-1',
      userId: 'user-1',
      eventType: 'page_view',
      route: '/muj-pripad',
      featureId: 'my_case_dossier',
      metadata: {},
      isAnonymous: false,
      createdAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    },
    {
      id: 'evt-seed-5',
      timestamp: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
      sessionId: 'sess-seed-anon-3',
      eventType: 'search',
      route: '/studie',
      featureId: 'studies_search',
      metadata: { query: 'střídavá péče kojenec' },
      isAnonymous: true,
      createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    },
  ];

  analyticsSetting: AnalyticsSetting = {
    id: 'analytics-settings-default',
    publicStatsEnabled: true,
    simulatedActivityEnabled: false,
    simulationMultiplier: 1.0,
    simulationMin: 0,
    simulationMax: 5,
    simulationTimeWindow: 15,
    updatedAt: new Date().toISOString(),
  };

  subjectVerifiedProfiles: SubjectVerifiedProfileDto[] = [];
  subjectInformationSources: SubjectInformationSourceDto[] = [];

  // Helper methods
  logAudit(action: string, module: string, details: string, user?: User | null) {
    const newLog: AuditLog = {
      id: 'aud-' + Date.now(),
      userId: user?.id || 'system',
      userEmail: user?.email || 'system@tatovacesta.cz',
      action,
      module,
      details,
      ipAddress: '127.0.0.1',
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.unshift(newLog);
    if (isPrismaAvailable()) {
      const userIdToVerify = user?.id;
      const saveAuditLog = async () => {
        let dbUserId: string | null = null;
        if (userIdToVerify) {
          const dbUser = await prisma.user.findUnique({
            where: { id: userIdToVerify },
            select: { id: true }
          });
          if (dbUser) {
            dbUserId = dbUser.id;
          }
        }
        await prisma.auditLog.create({
          data: {
            userId: dbUserId,
            userEmail: user?.email || 'system@tatovacesta.cz',
            action,
            module,
            details,
            ipAddress: '127.0.0.1',
          }
        });
      };
      saveAuditLog().catch(err => console.warn('Prisma logAudit error:', err));
    }
  }
}

export const dbStore = new MemoryStore();

// Auto-populate verified profiles and information sources for courts in in-memory mode
import { SoudyPopulationPipeline } from './dataPipeline/soudyPopulationPipeline';
SoudyPopulationPipeline.populateInMemory(dbStore).catch(err => {
  console.warn('[dbStore] Failed to auto-populate soudy verified metadata:', err);
});

