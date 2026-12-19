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
import { defaultOspodSubjekty, defaultNonOspodSubjekty, defaultRegistrRozsireniSubjekty, defaultRegistrOdbornici, defaultRegistrPruchodSubjekty } from './dbStore/subjekty';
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
  cases: ClientCase[] = [];
  caseParticipants: CaseParticipant[] = [];
  caseChildren: CaseChild[] = [];
  caseEvents: CaseEvent[] = [];
  caseDeadlines: CaseDeadline[] = [];
  caseTasks: CaseTask[] = [];
  caseNotes: CaseNote[] = [];
  caseDocuments: CaseDocument[] = [];
  caseEvidence: CaseEvidence[] = [];
  caseCommunications: CaseCommunication[] = [];
  careArrangements: CareArrangement[] = [];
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
      description: 'ALGOTECH a.s. patří mezi sponzory a technologické partnery projektu Táta má právo. Děkujeme za podporu technického zázemí portálu.',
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
      name: 'WEDOS Internet, a.s.',
      description: 'U WEDOS využíváme webhosting NoLimit a prostor pro soubory projektu ke stažení. Děkujeme za technologickou podporu portálu.',
      logoUrl: null,
      websiteUrl: 'https://www.wedos.cz',
      type: PartnerType.SPONSOR,
      order: 2,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'partner-3',
      name: 'FORPSI (Internet CZ, a.s.)',
      description: 'Doménu tatovacesta.cz obsluhují jmenné servery FORPSI. Děkujeme za podporu doménového zázemí portálu.',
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

  subjekty: Subjekt[] = [...defaultOspodSubjekty, ...defaultNonOspodSubjekty, ...defaultRegistrRozsireniSubjekty, ...defaultRegistrOdbornici, ...defaultRegistrPruchodSubjekty];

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

