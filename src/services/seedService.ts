import { legalDocumentsContent } from '../data/legalDocuments';
import { NAVIGATION_ITEMS } from '../config/navigation';
import { prisma, isPrismaAvailable } from '../db/prisma.ts';
import { DEFAULT_HOMEPAGE_PUCK_DATA } from '../puck/defaultPageData';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { hash as argonHash } from '@node-rs/argon2';
import { ensureAllModulePagesExist } from './PageService.ts';

export { ensureAllModulePagesExist };

export { hashPassword, ensureSuperAdminAccount, ensureSofieProfile } from './seedAdmin.ts';
import { hashPassword, ensureSuperAdminAccount, ensureSofieProfile } from './seedAdmin.ts';
import { seedCategoriesPages } from './seedContent.ts';
import { seedLegalAndState } from './seedLegalState.ts';
export async function seedDatabaseIfEmpty() {
  if (!prisma || !isPrismaAvailable()) {
    console.log('[Prisma Seed] Databáze není dostupná, přeskakuji seeding.');
    return;
  }

  // Ensure all existing AI modules are upgraded to gemini-1.5-flash
  try {
    const aiAssistant = await prisma.module.findUnique({ where: { key: 'ai_assistant' } });
    if (aiAssistant && aiAssistant.config) {
      const configObj = JSON.parse(aiAssistant.config as string);
      if (configObj.model === 'gemini-1.5-flash' || configObj.model === 'gemini-2.5-flash') {
        configObj.model = 'gemini-1.5-flash';
        await prisma.module.update({ where: { key: 'ai_assistant' }, data: { config: JSON.stringify(configObj) } });
      }
    }
    const copilot = await prisma.module.findUnique({ where: { key: 'admin_copilot' } });
    if (copilot && copilot.config) {
      const configObj = JSON.parse(copilot.config as string);
      if (configObj.aiModel === 'gemini-1.5-flash' || configObj.aiModel === 'gemini-2.5-flash') {
        configObj.aiModel = 'gemini-1.5-flash';
        await prisma.module.update({ where: { key: 'admin_copilot' }, data: { config: JSON.stringify(configObj) } });
      }
    }
  } catch (err) {
    console.error('Failed to update existing module models:', err);
  }

  if (!prisma || !isPrismaAvailable()) {
    console.log('[Prisma Seed] Databáze není dostupná, přeskakuji seeding.');
    return;
  }

  try {
    // 0. Ensure Super Admin is present or updated
    const adminResult = await ensureSuperAdminAccount();
    await ensureSofieProfile();
    if (adminResult.action === 'error' || !isPrismaAvailable()) {
      console.log('[Prisma Seed] Nastala chyba při inicializaci databáze nebo připojení selhalo, přeskakuji seeding.');
      return;
    }

    const userCount = await prisma.user.count().catch(() => 0);
    const navCount = await prisma.navigationItem.count().catch(() => 0);
    const pageCount = await prisma.page.count().catch(() => 0);
    const catCount = await prisma.category.count().catch(() => 0);
    const faqCount = await prisma.fAQ.count().catch(() => 0);

    if (userCount > 1 && navCount > 0 && pageCount > 0 && catCount > 0 && faqCount > 0) {
      console.log('[Prisma Seed] Databáze již obsahuje uživatele i kompletní CMS data. Kontroluji stránky modulů...');
      
      const modulesToUpsert = [
        {
          key: 'system-test-module',
          name: 'System Test Module (Technický Test)',
          version: '1.0.0',
          enabled: true,
          public: false,
          config: JSON.stringify({ maxRequestsPerMin: 100, debugMode: true, apiEndpointUrl: 'https://test.api' }),
          description: 'Demonstrační technický modul pro verifikaci funkčnosti Module Engine, RBAC a konfigurací.',
          icon: 'TestTube',
        },
        {
          key: 'child_support_calc',
          name: 'Kalkulačka výživného',
          version: '1.0.0',
          enabled: true,
          public: true,
          config: JSON.stringify({ minSalary: 20000, maxChildren: 5, useDoporučenéTabulkyMSP: true }),
          description: 'Orientační výpočet výživného dle doporučujících tabulek Ministerstva spravedlnosti ČR.',
          icon: 'Calculator',
        },
        {
          key: 'handover_simulator',
          name: 'Simulátor předávání dítěte',
          version: '1.0.0',
          enabled: true,
          public: true,
          config: JSON.stringify({ enableProtocolGenerator: true, requireGPSVerification: false }),
          description: 'Nástroj pro evidenci a bezpečné předávání dítěte včetně předávacích protokolů.',
          icon: 'RefreshCw',
        },
        {
          key: 'care_calendar',
          name: 'Kalendář péče',
          version: '1.0.0',
          enabled: true,
          public: true,
          config: JSON.stringify({ defaultRotationWeeks: 2, syncWithGoogleCalendar: true }),
          description: 'Plánovač střídavé péče, prázdnin a svátků pro bezkonfliktní organizaci času.',
          icon: 'Calendar',
        },
        {
          key: 'document_templates',
          name: 'Právní dokumenty a vzory',
          version: '1.0.0',
          enabled: true,
          public: true,
          config: JSON.stringify({ allowPDFDownload: true, enableCustomFields: true }),
          description: 'Generátor návrhů na úpravu poměrů k nezletilému dítěti, dohod a odvolání.',
          icon: 'FileText',
        },
        {
          key: 'volunteering',
          name: 'Dobrovolnictví a mentoring',
          version: '1.0.0',
          enabled: true,
          public: true,
          config: JSON.stringify({ requireApproval: true, allowPeerChat: true }),
          description: 'Spojení zkušených otců (mentorů) s táty v krizových opatrovnických situacích.',
          icon: 'Users',
        },
        {
          key: 'ai_assistant',
          name: 'AI Právní & Psychologický Asistent',
          version: '0.9.0',
          enabled: false,
          public: false,
          config: JSON.stringify({ model: 'gemini-1.5-flash', disclaimerNoticeRequired: true }),
          description: 'Inteligentní asistent navržený pro rychlou analýzu podání a přípravu na jednání OSPOD.',
          icon: 'Bot',
        },
        {
          key: 'admin_copilot',
          name: '🤖 Synthesis Admin Copilot',
          version: '1.0.0',
          enabled: true,
          public: false,
          config: JSON.stringify({ aiModel: 'gemini-1.5-flash', safetyCheck: true }),
          description: 'AI asistent pro správu, QA, analýzu a bezpečné provádění administrativních úkolů.',
          icon: 'Bot',
        }
      ];

      for (const mod of modulesToUpsert) {
        await prisma.module.upsert({
          where: { key: mod.key },
          update: {},
          create: mod,
        }).catch((e) => console.error(`[Prisma Seed] Error seeding module ${mod.key}:`, e));
      }

      await ensureAllModulePagesExist();
      return;
    }

    console.log('[Prisma Seed] Seeding databáze inicializačními daty...');

    // 1. Roles
    const rolesData = [
      { key: 'SUPER_ADMIN', name: 'Super Admin', description: 'Plný systémový přístup do všech vrstev (P0)', requiresMfa: true },
      { key: 'SYSTEM_ADMIN', name: 'System Admin', description: 'Správa systému a technické logy (P1)', requiresMfa: true },
      { key: 'CONTENT_MANAGER', name: 'Content Manager', description: 'Správa článků, navigace a CMS obsahu (P2)', requiresMfa: true },
      { key: 'LEGAL_EDITOR', name: 'Legal Editor', description: 'Úprava a verzování právních dokumentů (P2)', requiresMfa: true },
      { key: 'MODERATOR', name: 'Moderátor', description: 'Moderace příspěvků a poradny (P2)', requiresMfa: true },
      { key: 'VERIFIED_CONTRIBUTOR', name: 'Verified Contributor', description: 'Ověřený přispěvatel komunitního obsahu (P3)', requiresMfa: false },
      { key: 'REGISTERED_USER', name: 'Registered User', description: 'Běžný registrovaný uživatel (P4)', requiresMfa: false },
      { key: 'VERIFIED_USER', name: 'Verified User', description: 'Ověřený registrovaný uživatel (P4)', requiresMfa: false },
      { key: 'ADMIN', name: 'Administrátor', description: 'Správa obsahu, uživatelů a nastavení', requiresMfa: true },
      { key: 'VOLUNTEER', name: 'Dobrovolník', description: 'Mentoring a pomoc tátům', requiresMfa: false },
      { key: 'USER', name: 'Uživatel', description: 'Běžný registrovaný uživatel', requiresMfa: false },
    ];

    for (const r of rolesData) {
      await prisma.role.upsert({
        where: { key: r.key },
        update: { requiresMfa: r.requiresMfa, name: r.name, description: r.description },
        create: r,
      });
    }

    // 2. Granular Permissions (Phase 04B / 04C)
    const permissionsData = [
      { key: 'users.manage', name: 'Správa uživatelů', category: 'AUTH', description: 'Změny rolí a správa účtů (STRICT ADMIN ONLY)' },
      { key: 'content.publish', name: 'Publikování obsahu', category: 'CMS', description: 'Vytváření a úprava stránek a článků' },
      { key: 'legal.edit', name: 'Úprava právních dokumentů', category: 'COMPLIANCE', description: 'Verzování právních dokumentů a compliance' },
      { key: 'system.logs', name: 'Systémové logy', category: 'SYSTEM', description: 'Sledování technických logů a stavu systému' },
      { key: 'moderator.moderate', name: 'Moderace', category: 'MODERATION', description: 'Moderování komunitního obsahu' },
      { key: 'system.github.publish', name: 'Publikování na GitHub', category: 'SYSTEM', description: 'Nástroj pro přímé publikování zdrojového kódu na GitHub' },
      // Team Center Granular Permissions
      { key: 'team.access', name: 'Vstup do Team Centeru', category: 'TEAM', description: 'Základní přístup do spolkového centra pomoci a koordinace' },
      { key: 'team.tickets.view_assigned', name: 'Čtení přiřazených tiketů', category: 'TICKETS', description: 'Zobrazení a správa vlastních přiřazených klientských požadavků' },
      { key: 'team.tickets.view_all', name: 'Čtení celé fronty tiketů (Triage)', category: 'TICKETS', description: 'Přehled všech příchozích tiketů pro koordinaci a rozdělování' },
      { key: 'team.tickets.reply', name: 'Odpovídání a interní poznámky', category: 'TICKETS', description: 'Odesílání odpovědí klientům a vedení interních záznamů' },
      { key: 'team.tickets.assign', name: 'Přiřazování tiketů', category: 'TICKETS', description: 'Přiřazení a přerozdělení tiketů konkrétním mentorům a dobrovolníkům' },
      { key: 'team.tickets.close', name: 'Uzavírání tiketů', category: 'TICKETS', description: 'Označení tiketu za vyřešený nebo uzavřený' },
      { key: 'team.moderation.subjects', name: 'Schvalování institucí a pracovníků', category: 'MODERATION', description: 'Ověřování a schvalování navržených soudů, OSPOD a pracovníků' },
      { key: 'team.moderation.reviews', name: 'Moderace recenzí', category: 'MODERATION', description: 'Schvalování a správa uživatelských hodnocení' },
      { key: 'team.volunteers.view', name: 'Přehled dobrovolnické sítě', category: 'VOLUNTEERS', description: 'Zobrazení přihlášek dobrovolníků a ověření kodexů' },
      { key: 'team.knowledge.view', name: 'Čtení týmové znalostní báze', category: 'KNOWLEDGE', description: 'Přístup k interním metodickým postupům a krizovým manuálům' },
      { key: 'team.knowledge.edit', name: 'Úprava týmové znalostní báze', category: 'KNOWLEDGE', description: 'Tvorba a aktualizace interních návodů a metodik' },
    ];

    for (const p of permissionsData) {
      await prisma.permission.upsert({
        where: { key: p.key },
        update: { name: p.name, category: p.category, description: p.description },
        create: p,
      });
    }

    // Link Roles with Permissions (Granular Least Privilege Model)
    const rolePermissionMap: Record<string, string[]> = {
      SUPER_ADMIN: [
        'users.manage', 'content.publish', 'legal.edit', 'system.logs', 'moderator.moderate', 'system.github.publish',
        'team.access', 'team.tickets.view_assigned', 'team.tickets.view_all', 'team.tickets.reply', 'team.tickets.assign', 'team.tickets.close',
        'team.moderation.subjects', 'team.moderation.reviews', 'team.volunteers.view', 'team.knowledge.view', 'team.knowledge.edit'
      ],
      SYSTEM_ADMIN: [
        'users.manage', 'content.publish', 'legal.edit', 'system.logs',
        'team.access', 'team.tickets.view_assigned', 'team.tickets.view_all', 'team.tickets.reply', 'team.tickets.assign', 'team.tickets.close',
        'team.moderation.subjects', 'team.moderation.reviews', 'team.volunteers.view', 'team.knowledge.view', 'team.knowledge.edit'
      ],
      ADMIN: [
        'users.manage', 'content.publish', 'legal.edit', 'system.logs', 'moderator.moderate',
        'team.access', 'team.tickets.view_assigned', 'team.tickets.view_all', 'team.tickets.reply', 'team.tickets.assign', 'team.tickets.close',
        'team.moderation.subjects', 'team.moderation.reviews', 'team.volunteers.view', 'team.knowledge.view', 'team.knowledge.edit'
      ],
      CONTENT_MANAGER: [
        'content.publish', 'team.access', 'team.knowledge.view', 'team.knowledge.edit'
      ],
      LEGAL_EDITOR: [
        'legal.edit', 'content.publish', 'team.access', 'team.knowledge.view', 'team.knowledge.edit'
      ],
      MODERATOR: [
        'moderator.moderate', 'team.access', 'team.moderation.subjects', 'team.moderation.reviews', 'team.knowledge.view'
      ],
      VOLUNTEER: [
        'team.access', 'team.tickets.view_assigned', 'team.tickets.reply', 'team.knowledge.view'
      ],
      VERIFIED_CONTRIBUTOR: [
        'team.access', 'team.knowledge.view'
      ],
    };

    for (const [roleKey, permKeys] of Object.entries(rolePermissionMap)) {
      const role = await prisma.role.findUnique({ where: { key: roleKey } });
      if (role) {
        for (const permKey of permKeys) {
          const perm = await prisma.permission.findUnique({ where: { key: permKey } });
          if (perm) {
            await prisma.rolePermission.upsert({
              where: {
                roleId_permissionId: {
                  roleId: role.id,
                  permissionId: perm.id,
                },
              },
              update: {},
              create: {
                roleId: role.id,
                permissionId: perm.id,
              },
            });
          }
        }
      }
    }

    // 3. Default Users handled safely by ensureSuperAdminAccount via env variables

    // 4. Default ContentStrings
    const textData = [
      { key: 'home.hero.title', category: 'home', valueCzech: 'Táta má právo. Dítě má právo na oba rodiče.', valueEnglish: 'Dad Has a Right. Child Has a Right to Both Parents.', description: 'Hlavní nadpis na úvodní stránce', active: true },
      { key: 'home.hero.subtitle', category: 'home', valueCzech: 'Komplexní opora pro otce v opatrovnických situacích. Právní orientace, psychologická podpora a spravedlivá péče zohledňující NEJLEPŠÍ ZÁJEM DÍTĚTE.', valueEnglish: 'Comprehensive support for fathers in custody situations.', description: 'Podnadpis v hlavním banneru', active: true },
      { key: 'home.hero.cta', category: 'home', valueCzech: 'Prozkoumat poradnu', valueEnglish: 'Explore Advice', description: 'Tlačítko v hlavním banneru', active: true },
      { key: 'nav.home', category: 'nav', valueCzech: 'Domů', valueEnglish: 'Home', description: 'Položka menu Domů', active: true },
      { key: 'nav.about', category: 'nav', valueCzech: 'O projektu', valueEnglish: 'About', description: 'Položka menu O projektu', active: true },
      { key: 'nav.legal', category: 'nav', valueCzech: 'Právní poradna', valueEnglish: 'Legal Advice', description: 'Položka menu Právní poradna', active: true },
      { key: 'nav.modules', category: 'nav', valueCzech: 'Moduly & Nástroje', valueEnglish: 'Modules & Tools', description: 'Položka menu Moduly', active: true },
      { key: 'nav.compliance', category: 'nav', valueCzech: 'Dokumenty & Práva', valueEnglish: 'Documents & Compliance', description: 'Položka menu Compliance', active: true },
      { key: 'login.title', category: 'login', valueCzech: 'Přihlášení do portálu', valueEnglish: 'Portal Login', description: 'Nadpis přihlašovacího formuláře', active: true },
      { key: 'login.email', category: 'login', valueCzech: 'E-mailová adresa', valueEnglish: 'Email Address', description: 'Štítek pro emailové pole', active: true },
      { key: 'footer.copyright', category: 'footer', valueCzech: '© 2026 Táta má právo • Všechna práva vyhrazena', valueEnglish: '© 2026 Dad Has a Right • All rights reserved', description: 'Patička copyright', active: true },
      { key: 'core.principle.title', category: 'core', valueCzech: 'NEJLEPŠÍ ZÁJEM DÍTĚTE', valueEnglish: 'BEST INTERESTS OF THE CHILD', description: 'Hlavní princip portálu', active: true },
      { key: 'core.principle.desc', category: 'core', valueCzech: 'Všechna doporučení, nástroje a metodiky stavíme na nezpochybnitelném právu dítěte mít zdravý a rovnocenný vztah s oběma rodiči.', valueEnglish: 'All recommendations are built on the child\'s right to both parents.', description: 'Popis hlavního principu', active: true },
    ];

    for (const txt of textData) {
      await prisma.contentString.upsert({
        where: { key: txt.key },
        update: {},
        create: txt,
      });
    }

    // 5. Default Themes & Variables
    const defaultTheme = await prisma.theme.upsert({
      where: { key: 'default' },
      update: {},
      create: {
        key: 'default',
        name: 'Výchozí Světlý Vzhled',
        description: 'Oficiální barevný profil portálu Táta má právo',
        isDefault: true,
        active: true,
        context: 'GLOBAL',
      },
    });

    const themeVars = [
      { key: 'primary', value: '#1e3a8a', label: 'Hlavní (Primary)', category: 'color' },
      { key: 'secondary', value: '#0284c7', label: 'Sekundární (Secondary)', category: 'color' },
      { key: 'background', value: '#f8fafc', label: 'Pozadí (Background)', category: 'color' },
      { key: 'surface', value: '#ffffff', label: 'Povrch karet (Surface)', category: 'color' },
      { key: 'text', value: '#1e293b', label: 'Text těla (Text)', category: 'color' },
      { key: 'textMuted', value: '#64748b', label: 'Tlumený text (Text Muted)', category: 'color' },
      { key: 'heading', value: '#0f172a', label: 'Text nadpisů (Heading)', category: 'color' },
      { key: 'link', value: '#2563eb', label: 'Odkazy (Link)', category: 'color' },
      { key: 'border', value: '#e2e8f0', label: 'Rámečky (Border)', category: 'color' },
      { key: 'button', value: '#1e3a8a', label: 'Tlačítko (Button)', category: 'color' },
      { key: 'buttonHover', value: '#0f172a', label: 'Tlačítko Hover (Button Hover)', category: 'color' },
      { key: 'success', value: '#16a34a', label: 'Úspěch (Success)', category: 'color' },
      { key: 'warning', value: '#d97706', label: 'Varování (Warning)', category: 'color' },
      { key: 'error', value: '#dc2626', label: 'Chyba (Error)', category: 'color' },
    ];

    if (defaultTheme && defaultTheme.id) {
      for (const tv of themeVars) {
        const existing = await prisma.themeVariable.findFirst({
          where: { themeId: defaultTheme.id, key: tv.key },
        });
        if (!existing) {
          await prisma.themeVariable.create({
            data: {
              themeId: defaultTheme.id,
              key: tv.key,
              value: tv.value,
              label: tv.label,
              category: tv.category,
            },
          });
        }
      }
    }

    // 6. Default Modules
    const modulesData = [
      {
        key: 'system-test-module',
        name: 'System Test Module (Technický Test)',
        version: '1.0.0',
        enabled: true,
        public: false,
        config: JSON.stringify({ maxRequestsPerMin: 100, debugMode: true, apiEndpointUrl: 'https://test.api' }),
        description: 'Demonstrační technický modul pro verifikaci funkčnosti Module Engine, RBAC a konfigurací.',
        icon: 'TestTube',
      },
      {
        key: 'child_support_calc',
        name: 'Kalkulačka výživného',
        version: '1.0.0',
        enabled: true,
        public: true,
        config: JSON.stringify({ minSalary: 20000, maxChildren: 5, useDoporučenéTabulkyMSP: true }),
        description: 'Orientační výpočet výživného dle doporučujících tabulek Ministerstva spravedlnosti ČR.',
        icon: 'Calculator',
      },
      {
        key: 'handover_simulator',
        name: 'Simulátor předávání dítěte',
        version: '1.0.0',
        enabled: true,
        public: true,
        config: JSON.stringify({ enableProtocolGenerator: true, requireGPSVerification: false }),
        description: 'Nástroj pro evidenci a bezpečné předávání dítěte včetně předávacích protokolů.',
        icon: 'RefreshCw',
      },
      {
        key: 'care_calendar',
        name: 'Kalendář péče',
        version: '1.0.0',
        enabled: true,
        public: true,
        config: JSON.stringify({ defaultRotationWeeks: 2, syncWithGoogleCalendar: true }),
        description: 'Plánovač střídavé péče, prázdnin a svátků pro bezkonfliktní organizaci času.',
        icon: 'Calendar',
      },
      {
        key: 'document_templates',
        name: 'Právní dokumenty a vzory',
        version: '1.0.0',
        enabled: true,
        public: true,
        config: JSON.stringify({ allowPDFDownload: true, enableCustomFields: true }),
        description: 'Generátor návrhů na úpravu poměrů k nezletilému dítěti, dohod a odvolání.',
        icon: 'FileText',
      },
      {
        key: 'volunteering',
        name: 'Dobrovolnictví a mentoring',
        version: '1.0.0',
        enabled: true,
        public: true,
        config: JSON.stringify({ requireApproval: true, allowPeerChat: true }),
        description: 'Spojení zkušených otců (mentorů) s táty v krizových opatrovnických situacích.',
        icon: 'Users',
      },
      {
        key: 'ai_assistant',
        name: 'AI Právní & Psychologický Asistent',
        version: '0.9.0',
        enabled: false,
        public: false,
        config: JSON.stringify({ model: 'gemini-1.5-flash', disclaimerNoticeRequired: true }),
        description: 'Inteligentní asistent navržený pro rychlou analýzu podání a přípravu na jednání OSPOD.',
        icon: 'Bot',
      },
      {
        key: 'admin_copilot',
        name: '🤖 Synthesis Admin Copilot',
        version: '1.0.0',
        enabled: true,
        public: false,
        config: JSON.stringify({ aiModel: 'gemini-1.5-flash', safetyCheck: true }),
        description: 'AI asistent pro správu, QA, analýzu a bezpečné provádění administrativních úkolů.',
        icon: 'Bot',
      },
    ];

    for (const mod of modulesData) {
      await prisma.module.upsert({
        where: { key: mod.key },
        update: {},
        create: mod,
      });
    }

    await seedCategoriesPages();
    await seedLegalAndState();
    // 11. Audit Log Initial Entry
    const existingAdmin = await prisma.user.findFirst({
      where: { role: 'SUPER_ADMIN' },
    });

    if (existingAdmin) {
      await prisma.auditLog.create({
        data: {
          userId: existingAdmin.id,
          userEmail: existingAdmin.email,
          action: 'SYSTEM_INIT',
          module: 'CORE',
          details: 'PostgreSQL + Prisma architektura úspěšně inicializována.',
        },
      });
    } else {
      console.log('[Prisma Seed] SUPER_ADMIN neexistuje, přeskočení vytvoření inicializačního AuditLogu.');
    }

    console.log('[Prisma Seed] Seeding dokončen úspěšně!');
  } catch (error) {
    console.error('[Prisma Seed Error]:', error);
  }
}
