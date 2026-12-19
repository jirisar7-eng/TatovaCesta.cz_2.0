import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  answerQuestion, listPrivateMessages, markPrivateMessageRead, normalizePrivateMessagesPage,
  privateMessageFromQuestion, privateMessagesWhere, PRIVATE_MESSAGES_URL,
} from '../src/services/sofieChatQueue';
import { sofieAnswerPush } from '../src/services/pushEvents';
import { welcomeMessage } from '../src/components/sofie/sofieChatModel';

const now = new Date('2026-12-19T13:00:00Z');

// Zpráva je pohled na záznam fronty: odesílatel Sofie, dotaz i odpověď,
// nepřečtená dokud ji uživatel neotevře.
const record = {
  id: 'q1', question: 'Jak postupovat při nečinnosti OSPOD?', answer: 'Dobrý den…',
  route: '/', answeredAt: now, expiresAt: new Date(now.getTime() + 86400e3), messageReadAt: null,
};
const msg = privateMessageFromQuestion(record);
assert.equal(msg.sender, 'Sofie');
assert.equal(msg.subject, 'Odpověď Sofie na váš dotaz');
assert.equal(msg.body, 'Dobrý den…');
assert.equal(msg.unread, true);

// Jen vlastní, zodpovězené a nevypršelé zprávy (retence 7 dní platí dál).
const where = privateMessagesWhere('user-a', now);
assert.equal(where.userId, 'user-a');
assert.equal(where.status, 'ANSWERED');
assert.deepEqual(where.answer, { not: null });
assert.deepEqual(where.expiresAt, { gt: now });

// Výpis přes falešného klienta: předává where vlastníka, počítá nepřečtené.
let seenWhere: any = null;
let seenPage: any = null;
const listClient = {
  sofieChatQuestion: {
    findMany: async (args: any) => {
      seenWhere = args.where;
      seenPage = args;
      return [record, { ...record, id: 'q2', messageReadAt: now }];
    },
    // Počty platí pro všechny zprávy, ne jen vrácenou stránku.
    count: async (args: any) => (args.where.messageReadAt === null ? 51 : 73),
  },
};
const listed = await listPrivateMessages('user-a', listClient, now, { limit: 2, offset: 0 });
assert.equal(seenWhere.userId, 'user-a');
assert.equal(seenPage.skip, 0);
assert.equal(seenPage.take, 2);
assert.deepEqual(seenPage.orderBy, [{ answeredAt: 'desc' }, { id: 'desc' }]);
assert.equal(listed.items.length, 2);
assert.equal(listed.unreadCount, 51);
assert.equal(listed.totalCount, 73);
assert.equal(listed.hasMore, true);
assert.deepEqual(normalizePrivateMessagesPage({ limit: 9999, offset: -5 }), { limit: 50, offset: 0 });
assert.deepEqual(normalizePrivateMessagesPage({ limit: Number.NaN, offset: Number.NaN }), { limit: 50, offset: 0 });

// Označení přečtení jen vlastní zprávy; cizí ID = nenalezeno.
let seenUpdate: any = null;
let storedReadAt: Date | null = null;
const readClient = {
  sofieChatQuestion: {
    updateMany: async (args: any) => {
      seenUpdate = args;
      const own = args.where.userId === 'user-a' && args.where.id === 'q1';
      if (!own || storedReadAt) return { count: 0 };
      storedReadAt = args.data.messageReadAt;
      return { count: 1 };
    },
    findFirst: async (args: any) => (
      args.where.userId === 'user-a' && args.where.id === 'q1' && storedReadAt
        ? { id: 'q1', messageReadAt: storedReadAt }
        : null
    ),
  },
};
assert.ok(await markPrivateMessageRead('user-a', 'q1', readClient, now));
assert.equal(seenUpdate.where.userId, 'user-a');
assert.equal(seenUpdate.where.messageReadAt, null);
assert.equal(seenUpdate.data.messageReadAt, now);
// Opakované označení je idempotentní a původní čas přečtení nepřepíše.
const later = new Date(now.getTime() + 3600e3);
assert.equal((await markPrivateMessageRead('user-a', 'q1', readClient, later))?.readAt, now);
assert.equal(await markPrivateMessageRead('user-b', 'q1', readClient, now), null);
// Bez databáze služba chybu přizná (route vrátí 503, ne falešné 404).
await assert.rejects(() => markPrivateMessageRead('user-a', 'q1', null, now), /DATABASE_UNAVAILABLE/);

// Odpověď po vypršení retence záznam neoživí.
let answerWhere: any = null;
const answerClient = {
  sofieChatQuestion: {
    updateMany: async (args: any) => { answerWhere = args.where; return { count: 0 }; },
    findUnique: async () => null,
  },
};
assert.equal(await answerQuestion('q1', 'sofie:token', 'Odpověď', answerClient, now), null);
assert.deepEqual(answerWhere.expiresAt, { gt: now });

// Push odkazuje do soukromých zpráv a nenese obsah odpovědi.
assert.equal(PRIVATE_MESSAGES_URL, '/portal/zpravy');
const push = sofieAnswerPush(PRIVATE_MESSAGES_URL);
assert.equal(push.url, '/portal/zpravy');
assert.match(push.body, /soukromých zprávách/);
assert.equal(sofieAnswerPush(null).url, '/portal/zpravy');
assert.equal(sofieAnswerPush('//zlo.example').url, '/portal/zpravy');

// Chat přihlášenému pravdivě řekne, že odpověď přijde i do SZ;
// anonymnímu to neslibuje (účet nemá).
assert.match(welcomeMessage(true).text, /soukromých zpráv v profilu/);
assert.doesNotMatch(welcomeMessage(false).text, /soukromých zpráv/);

// Zapojení: routy jen pro přihlášeného, záložka v profilu, menu, migrace.
const routes = readFileSync('src/routes/sofieChatQueueRoutes.ts', 'utf8');
assert.match(routes, /\/private-messages', requireAuth/);
assert.match(routes, /\/private-messages\/:id\/read', requireAuth/);
assert.match(routes, /privateMessage: Boolean\(askerId\)/);
assert.match(routes, /sofieAnswerPush\(PRIVATE_MESSAGES_URL\)/);
assert.match(routes, /Cache-Control', 'no-store'/);
assert.match(routes, /const limit = Number\(req\.query\.limit\)/);
assert.match(routes, /req\.user\.status !== 'BANNED'/);
assert.match(routes, /Výpadek databáze není/);

const nav = readFileSync('src/components/private/profile/ProfileTabsNav.tsx', 'utf8');
assert.match(nav, /Soukromé zprávy/);
const view = readFileSync('src/components/private/UserProfileView.tsx', 'utf8');
assert.match(view, /PrivateMessagesTab/);
const hook = readFileSync('src/components/private/profile/useUserProfile.ts', 'utf8');
assert.match(hook, /\/portal\/zpravy/);
const dashboard = readFileSync('src/components/private/UserDashboard.tsx', 'utf8');
assert.match(dashboard, /\/portal\/zpravy/);
const navigation = readFileSync('src/config/navigation.ts', 'utf8');
assert.match(navigation, /Soukromé zprávy', url: '\/portal\/zpravy'/);

const tab = readFileSync('src/components/private/profile/PrivateMessagesTab.tsx', 'utf8');
assert.match(tab, /\/api\/private-messages/);
assert.match(tab, /min-h-11/);
assert.match(tab, /text-sm/);
assert.match(tab, /mažou po 7 dnech/);
assert.match(tab, /Načíst starší zprávy/);
assert.match(tab, /if \(!res\.ok\) throw new Error\('mark read failed'\)/);
const chatWindow = readFileSync('src/components/sofie/SofieChatWindow.tsx', 'utf8');
assert.match(chatWindow, /\/api\/sofie-chat\/questions'[\s\S]*getAuthHeaders\(\)/);

const schema = readFileSync('prisma/schema.prisma', 'utf8');
assert.match(schema, /messageReadAt DateTime\?/);
const mig = readFileSync('prisma/migrations/20261219_soukrome_zpravy_sofie/migration.sql', 'utf8');
assert.match(mig, /ADD COLUMN IF NOT EXISTS "messageReadAt"/);

console.log('soukrome-zpravy-sofie PASS');
