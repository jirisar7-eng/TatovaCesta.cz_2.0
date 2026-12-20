import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  CoParentService,
  stripSensitive,
  stableStringify,
  sha256Hex,
} from '../src/services/coparentService';
import { setPrismaClientForTest } from '../src/db/prisma';

// CoParent P0/P1 (18. 12. 2026): členství prostoru, žádné passwordHash/TOTP
// v odpovědích/exportu, skutečné ukládání deníku/spisu, pozvánky role/e-mail/
// rate-limit, schvalování druhým členem, export tvar+hash, pravdivé UI texty.
// Runtime proti živé DB je NOT_VERIFIED; tady běží služba nad fake delegáty.

const read = (p: string) => fs.readFileSync(p, 'utf8');

const owner = { id: 'owner-1', name: 'Otec', email: 'otec@example.cz' } as any;
const member = { id: 'member-1', name: 'Matka', email: 'matka@example.cz' } as any;
const stranger = { id: 'stranger-1', name: 'Cizí', email: 'cizi@example.cz' } as any;

function makeFakeDb() {
  const space: any = {
    id: 'space-1',
    title: 'Spolurodičovský prostor',
    conflictMode: 'COOPERATION',
    ownerId: owner.id,
    createdAt: new Date('2026-12-01T10:00:00Z'),
    children: [{ id: 'child-1', firstName: 'Ema', lastName: 'Nováková', birthDate: null, notes: null }],
    members: [
      { id: 'm1', spaceId: 'space-1', userId: owner.id, role: 'PARENT', user: { ...owner, passwordHash: 'HASH', totpSecret: 'TOTP', totpBackupCodes: ['x'] } },
      { id: 'm2', spaceId: 'space-1', userId: member.id, role: 'MOTHER', user: { ...member, passwordHash: 'HASH2', googleId: 'g1' } },
    ],
    events: [],
    handovers: [],
    expenses: [
      { id: 'exp-1', spaceId: 'space-1', title: 'Boty', amount: 900, currency: 'CZK', category: 'GENERAL', status: 'PENDING', createdBy: owner.id, createdAt: new Date() },
    ],
    requests: [
      { id: 'req-1', spaceId: 'space-1', requesterId: owner.id, type: 'SCHEDULE_CHANGE', details: 'Posun předání', status: 'PENDING', createdAt: new Date() },
    ],
    messages: [
      { id: 'msg-1', spaceId: 'space-1', senderId: owner.id, content: 'Ahoj', createdAt: new Date(), sender: { ...owner, passwordHash: 'HASH', totpTempSecret: 'T' } },
    ],
    agreements: [],
    documents: [],
    items: [],
    dailyUpdates: [],
    auditLogs: [
      { id: 'log-1', spaceId: 'space-1', userId: owner.id, action: 'INVITE_CREATED', entity: 'CoParentInvite', entityId: 'inv-old', details: 'Pozvánka s kódem CP-ABCD1234', createdAt: new Date() },
    ],
  };
  const invites: any[] = [];
  const auditLogs: any[] = [];
  let inviteCountLastHour = 0;

  const db: any = {
    coParentSpace: {
      findUnique: async ({ where }: any) => (where.id === space.id ? space : null),
      findFirst: async () => space,
      create: async ({ data }: any) => ({ id: 'space-new', ...data, members: [], children: [], documents: [] }),
      update: async ({ data }: any) => ({ ...space, ...data }),
    },
    coParentMember: {
      findFirst: async ({ where }: any) =>
        space.members.find((m: any) => m.spaceId === where.spaceId && m.userId === where.userId) || null,
      findMany: async () => space.members,
      create: async ({ data }: any) => {
        const m = { id: `m-${data.userId}`, ...data };
        space.members.push(m);
        return m;
      },
    },
    coParentExpense: {
      findUnique: async ({ where }: any) => space.expenses.find((e: any) => e.id === where.id) || null,
      create: async ({ data }: any) => {
        const e = { id: `exp-${space.expenses.length + 1}`, createdAt: new Date(), ...data };
        space.expenses.push(e);
        return e;
      },
      update: async ({ where, data }: any) => {
        const e = space.expenses.find((x: any) => x.id === where.id);
        Object.assign(e, data);
        return e;
      },
      updateMany: async ({ where, data }: any) => {
        const e = space.expenses.find((x: any) => x.id === where.id && x.status === where.status);
        if (!e) return { count: 0 };
        Object.assign(e, data);
        return { count: 1 };
      },
    },
    coParentRequest: {
      findUnique: async ({ where }: any) => space.requests.find((r: any) => r.id === where.id) || null,
      create: async ({ data }: any) => {
        const r = { id: `req-${space.requests.length + 1}`, createdAt: new Date(), ...data };
        space.requests.push(r);
        return r;
      },
      update: async ({ where, data }: any) => {
        const r = space.requests.find((x: any) => x.id === where.id);
        Object.assign(r, data);
        return r;
      },
      updateMany: async ({ where, data }: any) => {
        const r = space.requests.find((x: any) => x.id === where.id && x.status === where.status);
        if (!r) return { count: 0 };
        Object.assign(r, data);
        return { count: 1 };
      },
    },
    coParentInvite: {
      count: async () => inviteCountLastHour,
      updateMany: async ({ where, data }: any) => {
        let n = 0;
        for (const inv of invites) {
          if ((!where.id || inv.id === where.id) && (!where.spaceId || inv.spaceId === where.spaceId) && (!where.email || inv.email === where.email) && inv.status === where.status) {
            inv.status = data.status;
            n++;
          }
        }
        return { count: n };
      },
      create: async ({ data }: any) => {
        const inv = { id: `inv-${invites.length + 1}`, createdAt: new Date(), ...data };
        invites.push(inv);
        return inv;
      },
      findUnique: async ({ where }: any) => invites.find((i: any) => i.codeHash === where.codeHash) || null,
      update: async ({ where, data }: any) => {
        const inv = invites.find((i: any) => i.id === where.id);
        Object.assign(inv, data);
        return inv;
      },
    },
    coParentAuditLog: {
      create: async ({ data }: any) => {
        auditLogs.push(data);
        return { id: `log-${auditLogs.length}`, ...data };
      },
    },
    coParentMessage: {
      create: async ({ data }: any) => ({ id: 'msg-new', createdAt: new Date(), ...data, sender: { ...owner, passwordHash: 'HASH' } }),
    },
    coParentAgreement: {
      create: async ({ data }: any) => ({ id: 'agr-1', createdAt: new Date(), ...data }),
    },
  };
  return { db, space, invites, auditLogs, setInviteCount: (n: number) => { inviteCountLastHour = n; } };
}

function assertNoSecrets(value: unknown, label: string) {
  const json = JSON.stringify(value);
  for (const key of ['passwordHash', 'totpSecret', 'totpTempSecret', 'totpBackupCodes', 'googleId', 'microsoftId']) {
    assert.ok(!json.includes(key), `${label} nesmí obsahovat ${key}`);
  }
  assert.ok(!json.includes('HASH'), `${label} nesmí obsahovat hodnotu hashe`);
}

test('stripSensitive a stabilní hash exportu', () => {
  const clean = stripSensitive({ a: 1, user: { passwordHash: 'x', totpSecret: 'y', name: 'Ema' }, list: [{ totpBackupCodes: [] }] });
  assert.deepEqual(clean, { a: 1, user: { name: 'Ema' }, list: [{}] });
  assert.equal(stableStringify({ b: 1, a: 2 }), stableStringify({ a: 2, b: 1 }));
  assert.match(sha256Hex('x'), /^[0-9a-f]{64}$/);
});

test('členství prostoru: cizí uživatel je odmítnut všude', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  await assert.rejects(() => CoParentService.getDashboard('space-1', stranger.id), /Nejste členem/);
  await assert.rejects(() => CoParentService.exportAuditData('space-1', stranger.id), /Nejste členem/);
  await assert.rejects(() => CoParentService.getMembers('space-1', stranger.id), /Nejste členem/);
  await assert.rejects(() => CoParentService.createExpense('space-1', stranger.id, { title: 'X', amount: 10 }), /Nejste členem/);
  await assert.rejects(() => CoParentService.createRequest('space-1', stranger.id, 'OTHER', 'x'), /Nejste členem/);
  await assert.rejects(() => CoParentService.sendMessage('space-1', stranger.id, 'ahoj'), /Nejste členem/);
  await assert.rejects(() => CoParentService.createAgreement('space-1', stranger.id, { title: 'X', content: 'y' }), /Nejste členem/);
  await assert.rejects(() => CoParentService.updateConflictMode('space-1', 'DISAGREEMENT', stranger), /Nejste členem/);
  await assert.rejects(() => CoParentService.createInvite('space-1', stranger.id, 'a@b.cz'), /Nejste členem/);
  await assert.rejects(() => CoParentService.applyJudgmentSetup('space-1', stranger.id, {}), /Nejste členem/);
  await assert.rejects(() => CoParentService.updateExpenseStatus('exp-1', stranger.id, 'APPROVED'), /Nejste členem/);
  await assert.rejects(() => CoParentService.updateRequestStatus('req-1', stranger.id, 'APPROVED'), /Nejste členem/);
});

test('dashboard a členové bez passwordHash/TOTP, ze skutečných dat', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  const dashboard: any = await CoParentService.getDashboard('space-1', member.id);
  assertNoSecrets(dashboard, 'dashboard');
  assert.equal(dashboard.children.length, 1);
  assert.equal(dashboard.pendingExpenses.length, 1);
  assert.equal(dashboard.pendingRequests.length, 1);
  assert.ok(Array.isArray(dashboard.events) && Array.isArray(dashboard.agreements));
  const members = await CoParentService.getMembers('space-1', owner.id);
  assertNoSecrets(members, 'members');
});

test('export: stabilní tvar, ověřitelný SHA-256, bez tajemství, maskované kódy', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  const exp: any = await CoParentService.exportAuditData('space-1', owner.id);
  assertNoSecrets(exp, 'export');
  assert.equal(exp.spaceId, 'space-1');
  assert.equal(exp.spaceName, 'Spolurodičovský prostor');
  assert.ok(exp.generatedAt && exp.exportedAt && exp.requestedBy.includes(owner.email));
  assert.ok(Array.isArray(exp.logs) && Array.isArray(exp.auditLogs));
  assert.ok(!JSON.stringify(exp).includes('CP-ABCD1234'), 'starý kód pozvánky musí být maskovaný');
  const { auditHash, ...payload } = exp;
  assert.equal(auditHash, sha256Hex(stableStringify(payload)), 'hash musí odpovídat obsahu bez auditHash');
  assert.match(exp.hashNote, /Není to úřední pečeť/);
});

test('pozvánky: role od zvoucího, e-mail se ověřuje, rate-limit', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  await assert.rejects(() => CoParentService.createInvite('space-1', owner.id, 'neplatny'), /platný e-mail/);
  await assert.rejects(() => CoParentService.createInvite('space-1', owner.id, 'a@b.cz', 'SUPER_ADMIN'), /Neplatná role/);

  const invite: any = await CoParentService.createInvite('space-1', owner.id, '  Nova@Example.cz ', 'MEDIATOR');
  assert.equal(invite.email, 'nova@example.cz');
  assert.equal(invite.role, 'MEDIATOR');
  assert.match(invite.code, /^CP-[0-9A-F]{20}$/);
  assert.ok(!JSON.stringify(fake.auditLogs).includes(invite.code), 'kód nesmí být v audit logu');

  // Jiný e-mail pozvánku přijmout nemůže.
  await assert.rejects(
    () => CoParentService.acceptInvite(invite.code, { id: 'u-x', name: 'X', email: 'jiny@example.cz' } as any),
    /jiný e-mail/,
  );
  // Správný e-mail ano a roli určuje pozvánka.
  const accepted = await CoParentService.acceptInvite(invite.code, { id: 'u-nova', name: 'Nová', email: 'NOVA@example.cz' } as any);
  assert.equal(accepted.role, 'MEDIATOR');
  const createdMember = fake.space.members.find((m: any) => m.userId === 'u-nova');
  assert.equal(createdMember.role, 'MEDIATOR');
  // Opakované přijetí je odmítnuto.
  await assert.rejects(
    () => CoParentService.acceptInvite(invite.code, { id: 'u-nova', name: 'Nová', email: 'nova@example.cz' } as any),
    /již byla využita/,
  );

  fake.setInviteCount(5);
  await assert.rejects(() => CoParentService.createInvite('space-1', owner.id, 'dalsi@example.cz'), /limit pozvánek/);
});

test('výdaje a žádosti schvaluje druhý člen, ne autor', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  await assert.rejects(() => CoParentService.updateExpenseStatus('exp-1', owner.id, 'APPROVED'), /Vlastní výdaj/);
  const approved: any = await CoParentService.updateExpenseStatus('exp-1', member.id, 'APPROVED');
  assert.equal(approved.status, 'APPROVED');
  await assert.rejects(() => CoParentService.updateExpenseStatus('exp-1', member.id, 'REJECTED'), /už bylo rozhodnuto/);

  await assert.rejects(() => CoParentService.updateRequestStatus('req-1', owner.id, 'APPROVED'), /Vlastní žádost/);
  const req: any = await CoParentService.updateRequestStatus('req-1', member.id, 'REJECTED');
  assert.equal(req.status, 'REJECTED');
  await assert.rejects(() => CoParentService.updateRequestStatus('req-1', member.id, 'MAYBE'), /Neplatný stav/);
});

test('deník předávání a spis mají modely, migraci a žádné falešné 201', () => {
  const schema = read('prisma/schema.prisma');
  assert.match(schema, /model IncidentRecord \{/);
  assert.match(schema, /model CaseFile \{/);
  assert.match(schema, /model CoParentInvite \{[^}]*role\s+String\s+@default\("PARENT"\)/s);
  const migration = read('prisma/migrations/20261218_coparent_p0_p1/migration.sql');
  assert.match(migration, /CREATE TABLE "IncidentRecord"/);
  assert.match(migration, /CREATE TABLE "CaseFile"/);
  assert.match(migration, /ALTER TABLE "CoParentInvite" ADD COLUMN "role"/);

  const routes = read('src/routes/incidentRoutes.ts');
  assert.ok(!routes.includes('inc_${'), 'žádné falešné id incidentu');
  assert.ok(!routes.includes('cf_${'), 'žádné falešné id spisu');
  assert.match(routes, /503/);
  assert.match(routes, /incidentRecord/);
  assert.match(routes, /caseFile/);
});

test('UI: žádná vymyšlená data, schvalování v UI, BIFF pravdivě', () => {
  const overview = read('src/pages/portal/coparent/OverviewSection.tsx');
  for (const fakeText of ['U matky', 'ZŠ Karla Čapka', '1 450', 'Zítra v 16:00']) {
    assert.ok(!overview.includes(fakeText), `přehled nesmí obsahovat vymyšlené: ${fakeText}`);
  }
  assert.match(overview, /upcomingHandovers/);
  assert.match(overview, /pendingExpenses/);

  const childrenCalendar = read('src/pages/portal/coparent/ChildrenCalendarSection.tsx');
  assert.match(childrenCalendar, /dashboard\?\.children|dashboard\.children|children\.length/);
  assert.match(childrenCalendar, /events\.map/);
  assert.ok(!childrenCalendar.includes('+ Přidat událost'), 'mrtvé tlačítko pryč');

  const agreements = read('src/pages/portal/coparent/AgreementsMessagesSection.tsx');
  assert.match(agreements, /dashboard\?\.agreements/);
  assert.ok(!agreements.includes('Příklad dohody'));
  assert.match(agreements, /automaticky nekontroluje/);
  assert.ok(!agreements.includes('biff_communication'));

  const expenses = read('src/pages/portal/coparent/ExpensesSection.tsx');
  assert.match(expenses, /handleExpenseStatus\(exp\.id, 'APPROVED'\)/);
  assert.match(expenses, /handleExpenseStatus\(exp\.id, 'REJECTED'\)/);
  const requests = read('src/pages/portal/coparent/RequestsStatsExportSection.tsx');
  assert.match(requests, /handleRequestStatus\(req\.id, 'APPROVED'\)/);
  assert.match(requests, /SHA-256 kontrolní součet/);
  assert.ok(!requests.includes('neměnný'));
  assert.ok(!requests.includes('pro soud a OSPOD'));

  const hook = read('src/pages/portal/coparent/useCoParent.ts');
  assert.ok(!hook.includes('local_inc_'), 'žádný falešný lokální záznam předání');
  assert.ok(!hook.includes('Záznam připraven pro Osobní spis'), 'spis nesmí předstírat uložení');
  assert.match(hook, /Nepodařilo se uložit do Osobního spisu/);

  const inviteModal = read('src/components/coparent/InviteModal.tsx');
  assert.ok(!inviteModal.includes('CP-849201'), 'žádný falešný kód pozvánky');
  assert.ok(!inviteModal.includes('e-mail se automaticky neodesílá'), 'pozvánka se posílá e-mailem');
  assert.match(inviteModal, /emailSent/, 'modal pravdivě hlásí odeslání e-mailu');
  assert.match(inviteModal, /role/);

  const landing = read('src/components/public/CoParentPublicLandingView.tsx');
  for (const claim of ['nezpochybnitelnou', 'Certifikovaný', 'kryptografickým otiskem', 'mezinárodně uznávaná soudy', 'AI asistent pomáhá']) {
    assert.ok(!landing.includes(claim), `veřejná stránka nesmí tvrdit: ${claim}`);
  }

  const routes = read('src/routes/coparentRoutes.ts');
  assert.match(routes, /inviteCreateLimiter/);
  assert.match(routes, /inviteAcceptLimiter/);
  assert.match(routes, /requests\/status/);
});
