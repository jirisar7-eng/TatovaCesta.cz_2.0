import { prisma } from '../db/prisma.ts';
import { legalDocumentsContent } from '../data/legalDocuments';

export async function seedLegalAndState() {
    // 8. Legal Documents
    const complianceDocsData = [
      {
        key: 'terms',
        title: 'Podmínky užívání portálu',
        type: 'TERMS',
        description: 'Právní vymezení informativní povahy portálu a zřeknutí se odpovědnosti za právní rady',
        content: legalDocumentsContent.terms,
        version: '1.0.0',
      },
      {
        key: 'gdpr',
        title: 'Ochrana osobních údajů (GDPR)',
        type: 'PRIVACY',
        description: 'Pravidla zpracování a ochrany osobních údajů uživatelů dle nařízení GDPR',
        content: legalDocumentsContent.gdpr,
        version: '1.0.0',
      },
      {
        key: 'cookies',
        title: 'Zásady používání souborů cookie',
        type: 'COOKIES',
        description: 'Informace o používání technických a preferenčních souborů cookie',
        content: legalDocumentsContent.cookies,
        version: '1.0.0',
      },
      {
        key: 'legal',
        title: 'Moje právní dokumenty & Právní výhrada',
        type: 'LEGAL',
        description: 'Právní výhrada k vygenerovaným návrhům na úpravu poměrů a vzorům podání',
        content: legalDocumentsContent.legal,
        version: '1.0.0',
      },
      {
        key: 'volunteer_code',
        title: 'DOBROVOLNICKÝ KODEX • Táta má právo / Synthesis OS',
        type: 'VOLUNTEER_CODE',
        description: 'Etická pravidla, zásady komunikace a odpovědného jednání dobrovolníků projektu Táta má právo / Synthesis OS',
        content: legalDocumentsContent.volunteer_code,
        version: '1.0.0',
      },
      {
        key: 'ai_statement',
        title: 'Prohlášení o využití umělé inteligence (AI)',
        type: 'AI_STATEMENT',
        description: 'Prohlášení o vývoji portálu svépomocí s využitím AI, odborných zdrojů a právní výhradě',
        content: legalDocumentsContent.ai_statement,
        version: '1.0.0',
      },
      {
        key: 'dohoda-o-spolupraci',
        title: 'Dohoda o dobrovolné spolupráci (e-Smlouva)',
        type: 'VOLUNTEER_CODE',
        description: 'Dohoda o dobrovolné spolupráci, mlčenlivosti (NDA), ochraně informací, licenci k výstupům a GDPR',
        content: legalDocumentsContent.volunteer_agreement,
        version: '1.0.0',
      },
    ];

    for (const c of complianceDocsData) {
      const doc = await prisma.legalDocument.upsert({
        where: { key: c.key },
        update: {
          title: c.title,
          type: c.type,
          description: c.description,
        },
        create: {
          key: c.key,
          title: c.title,
          type: c.type,
          description: c.description,
        },
      });

      await prisma.legalDocumentVersion.upsert({
        where: { documentId_version: { documentId: doc.id, version: c.version } },
        update: {
          content: c.content,
          status: 'PUBLISHED',
        },
        create: {
          documentId: doc.id,
          version: c.version,
          content: c.content,
          status: 'PUBLISHED',
          author: 'Hlavní Správce (Super Admin)',
        },
      });
    }

    // 9. System Settings
    const systemSettingsData = [
      { key: 'site_title', value: 'Táta má právo', category: 'general', description: 'Název portálu' },
      { key: 'contact_email', value: 'info@tatovacesta.cz', category: 'general', description: 'Kontaktní email' },
      { key: 'maintenance_mode', value: 'false', category: 'system', description: 'Stav údržby' },
      { key: 'allow_registration', value: 'true', category: 'auth', description: 'Povolení registraci' },
    ];

    for (const s of systemSettingsData) {
      await prisma.systemSetting.upsert({
        where: { key: s.key },
        update: {},
        create: s,
      });
    }

    // 10. State Statistics & Court Cases (Státní data)
    console.log('[Prisma Seed] Seedování Státních dat (Statistiky, Judikatura, e-Sbírka)...');

    const defaultStateStatisticsData = [
      {
        id: 'stat-1',
        category: 'Péče o děti',
        title: 'Podíl střídavé péče schválené soudy',
        description: 'Procento dětí svěřených do střídavé péče obou rodičů po rozchodu rodičů v ČR.',
        value: '32 %',
        unit: '%',
        period: '2024/2025',
        source: 'Ministerstvo spravedlnosti ČR / ČSÚ',
        chartData: {
          labels: ['2020', '2021', '2022', '2023', '2024', '2025'],
          datasets: [{ label: 'Střídavá péče (%)', data: [18, 21, 24, 27, 30, 32] }],
        },
      },
      {
        id: 'stat-2',
        category: 'Péče o děti',
        title: 'Péče jednoho rodiče (výhradní péče matky)',
        description: 'Podíl rozhodnutí, kde bylo dítě svěřeno do výhradní péče matky.',
        value: '58 %',
        unit: '%',
        period: '2024/2025',
        source: 'Ministerstvo spravedlnosti ČR',
        chartData: {
          labels: ['2020', '2021', '2022', '2023', '2024', '2025'],
          datasets: [{ label: 'Výhradní péče matky (%)', data: [72, 68, 65, 62, 60, 58] }],
        },
      },
      {
        id: 'stat-3',
        category: 'Délka řízení',
        title: 'Průměrná délka opatrovnického řízení u okresních soudů',
        description: 'Průměrný počet dnů od podání návrhu na úpravu poměrů do vydání prvostupňového rozsudku.',
        value: '215',
        unit: 'dní',
        period: '2024/2025',
        source: 'Ministerstvo spravedlnosti ČR - Statistická ročenka',
        chartData: {
          labels: ['2021', '2022', '2023', '2024', '2025'],
          datasets: [{ label: 'Délka řízení (dny)', data: [245, 238, 225, 220, 215] }],
        },
      },
      {
        id: 'stat-4',
        category: 'Délka řízení',
        title: 'Průměrná doba rozhodování o předběžném opatření (§ 452 ZVR)',
        description: 'Doba rozhodování soudů o akutních návrzích na předběžnou úpravu poměrů dítěte.',
        value: '7',
        unit: 'dní',
        period: '2025',
        source: 'Ministerstvo spravedlnosti ČR',
        chartData: {
          labels: ['Zákonná lhůta', 'Průměrná praxe soudů'],
          datasets: [{ label: 'Dny', data: [7, 6.8] }],
        },
      },
      {
        id: 'stat-5',
        category: 'Výživné',
        title: 'Průměrná stanovená výše výživného na jedno dítě',
        description: 'Průměrné měsíční výživné určované soudy ČR podle věkových kategorií.',
        value: '3 850',
        unit: 'Kč',
        period: '2024/2025',
        source: 'Český statistický úřad (ČSÚ) / MS ČR',
        chartData: {
          labels: ['0-5 let', '6-11 let', '12-15 let', '16-26 let'],
          datasets: [{ label: 'Průměrné výživné (Kč)', data: [2800, 3500, 4200, 4900] }],
        },
      },
      {
        id: 'stat-6',
        category: 'Výživné',
        title: 'Míra plnění vyživovací povinnosti a náhradní výživné',
        description: 'Procento povinných rodičů hradících stanovené výživné řádně a včas.',
        value: '84 %',
        unit: '%',
        period: '2024/2025',
        source: 'Úřad práce ČR / Ministerstvo práce a sociálních věcí',
        chartData: {
          labels: ['Řádně placeno', 'Částečně placeno', 'Neplaceno'],
          datasets: [{ label: 'Podíl (%)', data: [84, 10, 6] }],
        },
      },
    ];

    for (const stat of defaultStateStatisticsData) {
      await prisma.stateStatistic.upsert({
        where: { id: stat.id },
        update: stat,
        create: stat,
      });
    }

    const defaultCourtCasesData = [
      {
        id: 'case-us-1506-23',
        fileNumber: 'I. ÚS 1506/23',
        court: 'Ústavní soud',
        title: 'Právo dítěte na péči obou rodičů a presumpce střídavé péče',
        summary: 'Stěžovatel (otec) se domáhal střídavé péče o nezletilého syna. Obecné soudy ji zamítly s odkazem na pracovní vytížení otce a nesouhlas matky. Ústavní soud rozhodnutí zrušil pro porušení článku 32 odst. 4 Listiny základních práv a svobod.',
        legalRatio: 'Svěření dítěte do střídavé péče by mělo být pravidlem, pokud jsou oba rodiče způsobilí dítě vychovávat a mají o jeho výchovu zájem. Nesouhlas jednoho z rodičů nebo jeho subjektivní výhrady samy o sobě nemohou být důvodem pro vyloučení střídavé péče.',
        tags: ['střídavá péče', 'základní práva', 'nesouhlas matky', 'rovnoprávnost rodičů'],
        fullTextUrl: 'https://nalus.usoud.cz/Search/GetText.aspx?sz=1-1506-23',
        publishedAt: new Date('2023-10-18'),
      },
      {
        id: 'case-us-3242-22',
        fileNumber: 'II. ÚS 3242/22',
        court: 'Ústavní soud',
        title: 'Předběžná opatření v opatrovnických věcech a bezdůvodné maření styku',
        summary: 'Matka opakovaně znemožňovala otci styk s dcerou pod záminkou onemocnění bez lékařského potvrzení. Otec požádal o předběžné opatření k úpravě styku, které krajský soud zamítl.',
        legalRatio: 'Pokud jeden z rodičů systematicky a bezdůvodně maří styk druhého rodiče s dítětem, je povinností obecných soudů zakročit pomocí předběžného opatření a zajistit obnovení a udržení rodičovské vazby bez zbytečného prodlení.',
        tags: ['předběžné opatření', 'maření styku', 'vynutitelnost práva', 'rychlost řízení'],
        fullTextUrl: 'https://nalus.usoud.cz/Search/GetText.aspx?sz=2-3242-22',
        publishedAt: new Date('2023-03-14'),
      },
      {
        id: 'case-us-1200-21',
        fileNumber: 'III. ÚS 1200/21',
        court: 'Ústavní soud',
        title: 'Zjišťování názoru nezletilého dítěte a role OSPOD',
        summary: 'Obecný soud neprovedl výslech 10letého dítěte ani nepřihlédl k jeho přání střídavé péče, přičemž se spolehl výhradně na stanovisko OSPOD, který střídavou péči nedoporučil.',
        legalRatio: 'OSPOD je pouze kolizním opatrovníkem, jehož názor nezavazuje soud. Soud je povinen zjišťovat názor dítěte odpovídajícím způsobem vzhledem k jeho věku a rozvojové úrovni a přihlížet k němu.',
        tags: ['názor dítěte', 'OSPOD', 'dokazování', 'vyslechnutí nezletilého'],
        fullTextUrl: 'https://nalus.usoud.cz/Search/GetText.aspx?sz=3-1200-21',
        publishedAt: new Date('2021-11-02'),
      },
      {
        id: 'case-ns-1890-22',
        fileNumber: '21 Cdo 1890/2022',
        court: 'Nejvyšší soud',
        title: 'Kritéria pro stanovení výživného při změně poměrů a střídavé péči',
        summary: 'Přezkum rozhodnutí o výši výživného při přechodu z výhradní péče matky na střídavou péči s ohledem na odlišné příjmy rodičů a úhradu mimořádných nákladů.',
        legalRatio: 'Při střídavé péči se výživné určuje oběma rodičům vzájemně tak, aby byla zajištěna srovnatelná životní úroveň dítěte u obou rodičů. Samotný fakt střídavé péče nevylučuje stanovení výživného rodiči s výrazně vyššími příjmy.',
        tags: ['výživné', 'změna poměrů', 'životní úroveň', 'příjmy rodičů'],
        fullTextUrl: 'https://www.nsoud.cz/Judikatura/judikatura_ns.nsf/WebSearch/21Cdo1890-2022',
        publishedAt: new Date('2022-08-25'),
      },
      {
        id: 'case-us-2482-24',
        fileNumber: 'I. ÚS 2482/24',
        court: 'Ústavní soud',
        title: 'Vzdálenost bydlišť rodičů a střídavá péče při nástupu do školy',
        summary: 'Matka se bez souhlasu otce odstěhovala s dítětem do vzdálenosti 120 km a tvrdila, že střídavá péče již není z důvodu vzdálenosti možná.',
        legalRatio: 'Jednostranné odstěhování jednoho z rodičů bez souhlasu druhého rodiče či rozhodnutí soudu nemůže jít k tíži rodiče, který změnu nezpůsobil. Soudy musí zkoumat motivaci k odstěhování a možnost zachování střídavé péče či úpravy širšího styku.',
        tags: ['odstěhování', 'vzdálenost bydlišť', 'školní docházka', 'střídavá péče'],
        fullTextUrl: 'https://nalus.usoud.cz/Search/GetText.aspx?sz=1-2482-24',
        publishedAt: new Date('2024-05-10'),
      },
    ];

    for (const c of defaultCourtCasesData) {
      await prisma.courtCase.upsert({
        where: { fileNumber: c.fileNumber },
        update: c,
        create: c,
      });
    }

    const defaultLawsData = [
      {
        code: '89/2012',
        title: 'Zákon č. 89/2012 Sb., občanský zákoník',
        content: JSON.stringify({ summary: 'Občanský zákoník upravuje osobnostní práva, rodinné právo, opatrovnictví a věcná práva.' }),
      },
      {
        code: '359/1999',
        title: 'Zákon č. 359/1999 Sb., o sociálně-právní ochraně dětí (zOSPOD)',
        content: JSON.stringify({ summary: 'Zákon o sociálně-právní ochraně dětí upravuje ochranu práv dětí, OSPOD a pěstounskou péči.' }),
      },
      {
        code: '292/2013',
        title: 'Zákon č. 292/2013 Sb., o zvláštních řízeních soudních',
        content: JSON.stringify({ summary: 'Zákon o zvláštních řízeních soudních upravuje opatrovnické řízení a péči soudu o nezletilé.' }),
      },
      {
        code: '99/1963',
        title: 'Zákon č. 99/1963 Sb., občanský soudní řád',
        content: JSON.stringify({ summary: 'Občanský soudní řád upravuje postupy soudů v občanském soudním řízení a dokazování.' }),
      },
    ];

    for (const law of defaultLawsData) {
      await prisma.law.upsert({
        where: { code: law.code },
        update: law,
        create: law,
      });
    }

    // 12. Partners
    const defaultPartnersData = [
      {
        id: 'partner-1',
        name: 'ALGOTECH a.s.',
        description: 'Společnost ALGOTECH a.s. se stala třetím klíčovým sponzorem projektu a poskytla bezplatný vysokovýkonný Cloud VPS server pro spolehlivý chod backendových mikroslužeb, databází a AI asistentů.',
        logoUrl: null,
        websiteUrl: 'https://www.algotech.cz',
        type: 'SPONSOR',
        order: 1,
        isActive: true,
      },
      {
        id: 'partner-2',
        name: 'WEDOS Internet, a.s.',
        description: 'Společnost WEDOS Internet, a.s. poskytla projektu „Táta má právo“ bezplatnou technologickou podporu a profesionální webhosting NoLimit pro rychlý, bezpečný a stabilní chod.',
        logoUrl: null,
        websiteUrl: 'https://www.wedos.cz',
        type: 'SPONSOR',
        order: 2,
        isActive: true,
      },
      {
        id: 'partner-3',
        name: 'FORPSI (Internet CZ, a.s.)',
        description: 'Společnost FORPSI (Internet CZ, a.s.) se stala oficiálním sponzorem doménové infrastruktury a věnovala bezplatnou registraci domény tatovacesta.cz pro náš projekt.',
        logoUrl: null,
        websiteUrl: 'https://www.forpsi.com',
        type: 'PARTNER',
        order: 3,
        isActive: true,
      },
    ];

    for (const partner of defaultPartnersData) {
      // @ts-ignore
      await prisma.partner.upsert({
        where: { id: partner.id },
        update: partner,
        create: partner,
      });
    }

}
