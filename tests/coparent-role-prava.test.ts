import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { CoParentService } from '../src/services/coparentService';
import { CoParentSharingService } from '../src/services/coparentSharing';
import { isParentRole, coparentRoleRightsText } from '../src/services/coparent/roles';
import { setPrismaClientForTest } from '../src/db/prisma';

// CoParent práva rolí + nový kód pozvánky (19. 12. 2026):
// mediátor/advokát = jen čtení a komunikace, rodič = plná práva,
// vymáhané na backendu; čekající pozvánku lze poslat znovu s novým
// kódem (starý zneplatněný, e-mail pravdivě ohlášený, kód ne do auditu).
// Runtime proti živé DB je NOT_VERIFIED; fake delegáty jako u pozvánek.

const read = (p: string) => fs.readFileSync(p, 'utf8');
const owner = { id: 'otec-1', name: 'Otec', email: 'otec@example.cz' } as any;
const mother = { id: 'matka-1', name: 'Matka', email: 'matka@example.cz' } as any;
const mediator = { id: 'mediator-1', name: 'Mediátor', email: 'mediator@example.cz' } as any;
const lawyer = { id: 'advokat-1', name: 'Advokát', email: 'advokat@example.cz' } as any;

function makeFakeDb() {
  const users: Record<string, any> = {};
  for (const u of [owner, mother, mediator, lawyer]) {
    users[u.id] = { ...u, googleEmail: null, microsoftEmail: null };
  }
  const space: any = {
    id: 'space-1', title: 'Prostor', conflictMode: 'COOPERATION', ownerId: owner.id,
    createdAt: new Date('2026-12-10T10:00:00Z'),
    members: [
      { id: 'm1', spaceId: 'space-1', userId: owner.id, role: 'FATHER', user: users[owner.id] },
      { id: 'm2', spaceId: 'space-1', userId: mother.id, role: 'MOTHER', user: users[mother.id] },
      { id: 'm3', spaceId: 'space-1', userId: mediator.id, role: 'MEDIATOR', user: users[mediator.id] },
      { id: 'm4', spaceId: 'space-1', userId: lawyer.id, role: 'LAWYER', user: users[lawyer.id] },
    ],
    children: [], events: [], handovers: [],
    expenses: [{ id: 'exp-1', spaceId: 'space-1', title: 'Boty', amount: 900, currency: 'CZK', status: 'PENDING', createdBy: owner.id }],
    requests: [{ id: 'req-1', spaceId: 'space-1', requesterId: owner.id, type: 'OTHER', details: 'x', status: 'PENDING' }],
    messages: [], agreements: [], documents: [], items: [], dailyUpdates: [], auditLogs: [],
  };
  const invites: any[] = [];
  const auditLogs: any[] = [];
  let seq = 0;
  const generic = (arr: any[]) => ({
    create: async ({ data }: any) => { const r = { id: `r-${++seq}`, createdAt: new Date(), ...data }; arr.push(r); return r; },
    findUnique: async ({ where }: any) => arr.find((r) => r.id === where.id) || null,
    update: async ({ where, data }: any) => { const r = arr.find((x) => x.id === where.id); Object.assign(r, data); return r; },
  });
  const db: any = {
    user: { findUnique: async ({ where }: any) => users[where.id] || null },
    coParentSpace: {
      findUnique: async ({ where }: any) => (where.id === space.id ? space : null),
      update: async ({ data }: any) => Object.assign(space, data),
    },
    coParentMember: {
      findFirst: async ({ where }: any) =>
        space.members.find((m: any) => m.spaceId === where.spaceId && m.userId === where.userId) || null,
      findMany: async ({ where }: any) => space.members.filter((m: any) => m.spaceId === where.spaceId),
      create: async ({ data }: any) => { const m = { id: `m-${++seq}`, ...data, user: users[data.userId] }; space.members.push(m); return m; },
      delete: async ({ where }: any) => {
        const i = space.members.findIndex((m: any) => m.id === where.id);
        return space.members.splice(i, 1)[0];
      },
    },
    coParentInvite: {
      count: async ({ where }: any) => invites.filter((i) =>
        i.invitedBy === where.invitedBy && i.createdAt >= where.createdAt.gte).length,
      updateMany: async ({ where, data }: any) => {
        let n = 0;
        for (const inv of invites) {
          if ((!where.id || inv.id === where.id) && (!where.spaceId || inv.spaceId === where.spaceId) && (!where.email || inv.email === where.email) && inv.status === where.status) { inv.status = data.status; n++; }
        }
        return { count: n };
      },
      create: async ({ data }: any) => { const inv = { id: `inv-${++seq}`, createdAt: new Date(), ...data }; invites.push(inv); return inv; },
      findUnique: async ({ where }: any) => invites.find((i) => i.codeHash === where.codeHash || i.id === where.id) || null,
      findMany: async ({ where }: any) => invites.filter((i) => i.spaceId === where.spaceId && i.status === where.status),
      update: async ({ where, data }: any) => { const inv = invites.find((i) => i.id === where.id); Object.assign(inv, data); return inv; },
    },
    coParentChild: generic(space.children),
    coParentEvent: generic(space.events),
    coParentHandover: generic(space.handovers),
    coParentItem: generic(space.items),
    coParentDailyUpdate: generic(space.dailyUpdates),
    coParentDocument: generic(space.documents),
    coParentExpense: generic(space.expenses),
    coParentAgreement: generic(space.agreements),
    coParentRequest: generic(space.requests),
    coParentMessage: generic(space.messages),
    coParentAuditLog: { create: async ({ data }: any) => { auditLogs.push(data); return { id: `log-${++seq}`, ...data }; } },
  };
  return { db, space, invites, auditLogs };
}

const forbidden = /jen rodič/;

test('role: rodičovské vs omezené, neznámá fail-closed', () => {
  for (const r of ['PARENT', 'FATHER', 'MOTHER']) assert.equal(isParentRole(r), true, r);
  for (const r of ['MEDIATOR', 'LAWYER', 'SUPER_ADMIN', '', null, undefined]) {
    assert.equal(isParentRole(r), false, String(r));
  }
  assert.match(coparentRoleRightsText('MEDIATOR'), /Jen čtení a komunikace/);
  assert.match(coparentRoleRightsText('MOTHER'), /Plná rodičovská práva/);
});

test('mediátor a advokát: čtení+komunikace ano, správa a zápisy 403', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  for (const actor of [mediator, lawyer]) {
    // čtení + komunikace
    const dash: any = await CoParentService.getDashboard('space-1', actor.id);
    assert.deepEqual(dash.pendingInvites, [], 'čekající pozvánky s kódem omezená role nevidí');
    await CoParentService.sendMessage('space-1', actor.id, 'Dobrý den, navrhuji termín.');
    await CoParentService.createRequest('space-1', actor.id, 'OTHER', 'Prosím o vyjádření.');
    // zakázané
    await assert.rejects(() => CoParentService.createInvite('space-1', actor.id, 'x@example.cz'), forbidden);
    await assert.rejects(() => CoParentSharingService.listPendingInvites('space-1', actor.id), forbidden);
    await assert.rejects(() => CoParentSharingService.revokeInvite('space-1', actor.id, 'inv-1'), forbidden);
    await assert.rejects(() => CoParentSharingService.resendInvite('space-1', actor.id, 'inv-1'), forbidden);
    await assert.rejects(() => CoParentSharingService.removeMember('space-1', actor.id, mother.id), forbidden);
    await assert.rejects(() => CoParentSharingService.addChild('space-1', actor.id, { firstName: 'A', lastName: 'B' }), forbidden);
    await assert.rejects(() => CoParentService.createAgreement('space-1', actor.id, { title: 'D', content: 'x' }), forbidden);
    await assert.rejects(() => CoParentService.createExpense('space-1', actor.id, { title: 'V', amount: 100 }), forbidden);
    await assert.rejects(() => CoParentService.updateRequestStatus('req-1', actor.id, 'APPROVED'), forbidden);
    await assert.rejects(() => CoParentService.updateExpenseStatus('exp-1', actor.id, 'APPROVED'), forbidden);
    await assert.rejects(() => CoParentService.updateConflictMode('space-1', 'DISAGREEMENT', actor), forbidden);
    await assert.rejects(() => CoParentSharingService.createEvent('space-1', actor.id,
      { title: 'E', startDate: '2026-12-20T10:00:00Z' }), forbidden);
    await assert.rejects(() => CoParentSharingService.createDocument('space-1', actor.id,
      { title: 'Dok', fileUrl: 'https://example.cz/d.pdf' }), forbidden);
  }
  // sami prostor opustit smí
  const left: any = await CoParentSharingService.removeMember('space-1', lawyer.id, lawyer.id);
  assert.equal(left.success, true);
});

test('rodič (matka, ne vlastník) má plná práva vč. pozvánek a dětí', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  const child: any = await CoParentSharingService.addChild('space-1', mother.id,
    { firstName: 'Ema', lastName: 'Testová' });
  assert.equal(child.firstName, 'Ema');
  const invite: any = await CoParentService.createInvite('space-1', mother.id, 'novy@example.cz', 'MEDIATOR',
    { sendEmail: async () => ({ sent: true }) });
  assert.equal(invite.emailSent, true);
  const pending: any[] = await CoParentSharingService.listPendingInvites('space-1', mother.id);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].code, undefined);
});

test('znovu poslat: nový kód, starý zneplatněný, e-mail pravdivě, kód ne do auditu', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  const sent: any[] = [];
  const sendEmail = async (to: string, subject: string, html: string, text: string) => {
    sent.push({ to, subject, html, text });
    return { sent: true };
  };
  const first: any = await CoParentService.createInvite('space-1', owner.id, 'pozvana@example.cz', 'MOTHER', { sendEmail });
  const resent: any = await CoParentSharingService.resendInvite('space-1', owner.id, first.id, { sendEmail });
  assert.notEqual(resent.code, first.code);
  assert.equal(resent.email, 'pozvana@example.cz');
  assert.equal(resent.role, 'MOTHER');
  assert.equal(resent.emailSent, true);
  assert.equal(fake.invites.find((i) => i.id === first.id).status, 'REVOKED');
  assert.equal(fake.invites.find((i) => i.id === resent.id).status, 'PENDING');
  assert.ok(sent[sent.length - 1].text.includes(resent.code), 'e-mail nese nový kód');
  assert.ok(!JSON.stringify(fake.auditLogs).includes(resent.code), 'kód není v audit logu');
  assert.ok(!JSON.stringify(fake.auditLogs).includes(first.code), 'starý kód není v audit logu');
  // starý kód už nejde přijmout, nový ano
  await assert.rejects(
    () => CoParentService.acceptInvite(first.code, { id: 'u-nova', name: 'Nová', email: 'pozvana@example.cz' } as any),
    /využita, zneplatněna/,
  );
  const accepted: any = await CoParentService.acceptInvite(resent.code,
    { id: 'u-nova', name: 'Nová', email: 'pozvana@example.cz' } as any);
  assert.equal(accepted.role, 'MOTHER');
  // bez SMTP: pravdivě emailSent=false, pozvánka existuje
  const second: any = await CoParentService.createInvite('space-1', owner.id, 'dalsi@example.cz', 'PARENT',
    { sendEmail: async () => ({ sent: false, skipped: 'smtp-not-configured' }) });
  const resent2: any = await CoParentSharingService.resendInvite('space-1', owner.id, second.id,
    { sendEmail: async () => ({ sent: false, skipped: 'smtp-not-configured' }) });
  assert.equal(resent2.emailSent, false);
  assert.equal(resent2.emailSkipped, 'smtp-not-configured');
  assert.ok(resent2.code);
});

test('UI, manuál a changelog pravdivě o právech a novém kódu', () => {
  const settings = read('src/pages/portal/coparent/SettingsSection.tsx');
  assert.match(settings, /Znovu poslat \/ nový kód/);
  assert.match(settings, /E-mail se nepodařilo odeslat/);
  const modal = read('src/components/coparent/InviteModal.tsx');
  assert.match(modal, /Mediátor a advokát \/ právní zástupce mají jen čtení a komunikaci/);
  assert.match(read('src/config/userManual.ts'), /Mediátor a advokát mají jen čtení a komunikaci/);
  assert.match(read('src/config/changelog.ts'), /mediátor a advokát mají jen čtení a komunikaci/);
  assert.match(read('src/routes/coparentRoutes.ts'), /invite\/resend/);
});
