import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  CoParentService, COPARENT_ROLES, COPARENT_ROLE_LABELS,
} from '../src/services/coparentService';
import { CoParentSharingService } from '../src/services/coparentSharing';
import { buildCoParentInviteEmail } from '../src/services/emailService';
import { setPrismaClientForTest } from '../src/db/prisma';

// CoParent pozvánky e-mailem + viditelný kód (Jiří 19. 12. 2026):
// „nikde nevidím samotný kód pozvánky“, „Měl by se poslat email“ a
// k výběru rolí Rodič/Otec/Matka/Mediátor/Advokát „Musí fungovat i další“.
// - createInvite pošle e-mail s kódem, rolí česky, platností 48 h a odkazem;
//   bez SMTP pravdivě emailSent=false a pozvánka dál existuje,
// - čekající pozvánky vrací kód jen ověřenému členu prostoru,
// - všechny role projdou vytvořením i přijetím se správnou rolí,
// - kód nikdy do audit logu.
// Runtime proti živé DB a skutečné SMTP doručení jsou NOT_VERIFIED;
// tady běží služby nad fake delegáty a injektovaným odesílatelem.

const read = (p: string) => fs.readFileSync(p, 'utf8');

const owner = { id: 'otec-1', name: 'Otec <b>Test</b>', email: 'otec@example.cz' } as any;
const member = { id: 'matka-1', name: 'Matka', email: 'matka@example.cz' } as any;
const stranger = { id: 'cizi-1', name: 'Cizí', email: 'cizi@example.cz' } as any;

function makeFakeDb() {
  const users: Record<string, any> = {
    [owner.id]: { ...owner, googleEmail: null, microsoftEmail: null },
    [member.id]: { ...member, googleEmail: null, microsoftEmail: null },
    [stranger.id]: { ...stranger, googleEmail: null, microsoftEmail: null },
  };
  const space: any = {
    id: 'space-1', title: 'Spolurodičovský prostor', conflictMode: 'COOPERATION',
    ownerId: owner.id, createdAt: new Date('2026-12-10T10:00:00Z'),
    members: [
      { id: 'm-otec', spaceId: 'space-1', userId: owner.id, role: 'FATHER', user: users[owner.id] },
      { id: 'm-matka', spaceId: 'space-1', userId: member.id, role: 'MOTHER', user: users[member.id] },
    ],
    children: [], events: [], handovers: [], expenses: [], requests: [],
    messages: [], agreements: [], documents: [], items: [], dailyUpdates: [],
  };
  const invites: any[] = [];
  const auditLogs: any[] = [];
  let seq = 0;

  const db: any = {
    user: {
      findUnique: async ({ where }: any) => users[where.id] || null,
    },
    coParentSpace: {
      findUnique: async ({ where }: any) => (where.id === space.id ? space : null),
    },
    coParentMember: {
      findFirst: async ({ where }: any) =>
        space.members.find((m: any) => m.spaceId === where.spaceId && m.userId === where.userId) || null,
      findMany: async ({ where }: any) =>
        space.members.filter((m: any) => m.spaceId === where.spaceId),
      create: async ({ data }: any) => {
        const m = { id: `m-${++seq}`, ...data, user: users[data.userId] };
        space.members.push(m);
        return m;
      },
    },
    coParentInvite: {
      count: async ({ where }: any) => invites.filter((i) =>
        i.invitedBy === where.invitedBy && i.createdAt >= where.createdAt.gte).length,
      updateMany: async ({ where, data }: any) => {
        let n = 0;
        for (const inv of invites) {
          if ((!where.id || inv.id === where.id) && (!where.spaceId || inv.spaceId === where.spaceId) && (!where.email || inv.email === where.email) && inv.status === where.status) {
            inv.status = data.status; n++;
          }
        }
        return { count: n };
      },
      create: async ({ data }: any) => {
        const inv = { id: `inv-${++seq}`, createdAt: new Date(), ...data };
        invites.push(inv);
        return inv;
      },
      findUnique: async ({ where }: any) =>
        invites.find((i) => i.codeHash === where.codeHash || i.id === where.id) || null,
      findMany: async ({ where }: any) =>
        invites.filter((i) => i.spaceId === where.spaceId && i.status === where.status),
      update: async ({ where, data }: any) => {
        const inv = invites.find((i) => i.id === where.id);
        Object.assign(inv, data);
        return inv;
      },
    },
    coParentAuditLog: {
      create: async ({ data }: any) => { auditLogs.push(data); return { id: `log-${++seq}`, ...data }; },
    },
  };
  return { db, space, invites, auditLogs, users };
}

test('všechny role: vytvoření pošle e-mail s kódem a přijetí nese správnou roli', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  const sent: any[] = [];
  const sendEmail = async (to: string, subject: string, html: string, text: string) => {
    sent.push({ to, subject, html, text });
    return { sent: true };
  };

  for (const role of COPARENT_ROLES) {
    const email = `pozvany-${role.toLowerCase()}@example.cz`;
    const invite: any = await CoParentService.createInvite(
      'space-1', owner.id, email, role, { sendEmail },
    );
    assert.equal(invite.role, role);
    assert.equal(invite.emailSent, true, `${role}: e-mail odeslán`);
    assert.ok(!('emailSkipped' in invite));

    const mail = sent[sent.length - 1];
    assert.equal(mail.to, email);
    assert.match(mail.subject, /Pozvánka do CoParent/);
    assert.ok(mail.text.includes(invite.code), `${role}: kód v textu e-mailu`);
    assert.ok(mail.html.includes(invite.code), `${role}: kód v HTML e-mailu`);
    assert.ok(mail.text.includes(COPARENT_ROLE_LABELS[role]), `${role}: role česky v e-mailu`);
    assert.match(mail.text, /48 hodin/);
    assert.ok(mail.text.includes('https://tatovacesta.cz/coparent-hub'));
    assert.match(mail.text, /Google\/Microsoft/);
    // Jméno zvoucího s HTML se v HTML verzi escapuje.
    assert.ok(!mail.html.includes('<b>Test</b>'), 'jméno zvoucího escapované');

    const userId = `u-${role.toLowerCase()}`;
    fake.users[userId] = { id: userId, name: role, email, googleEmail: null, microsoftEmail: null };
    const accepted = await CoParentService.acceptInvite(
      invite.code, { id: userId, name: role, email } as any,
    );
    assert.equal(accepted.role, role, `${role}: přijetí nese roli pozvánky`);
    assert.ok(fake.space.members.some((m: any) => m.userId === userId && m.role === role));
  }
  assert.equal(sent.length, COPARENT_ROLES.length);

  // Kód pozvánky nikdy do audit logu.
  for (const inv of fake.invites) {
    assert.ok(!JSON.stringify(fake.auditLogs).includes(inv.code), 'kód nesmí být v audit logu');
  }
});

test('bez SMTP: emailSent=false, pozvánka existuje a kód je vidět členu', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  const smtpKeys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'];
  const saved = Object.fromEntries(smtpKeys.map((k) => [k, process.env[k]]));
  for (const k of smtpKeys) delete process.env[k];
  try {
    const invite: any = await CoParentService.createInvite(
      'space-1', owner.id, 'bez-smtp@example.cz', 'MEDIATOR',
    );
    assert.equal(invite.emailSent, false, 'bez SMTP se úspěch netvrdí');
    assert.equal(invite.emailSkipped, 'smtp-not-configured');
    assert.ok(invite.code, 'kód existuje i bez e-mailu');
    assert.equal(fake.invites.length, 1);
    assert.equal(fake.invites[0].status, 'PENDING', 'pozvánka dál čeká na přijetí');

    // Selhání odesílatele pozvánku taky neruší.
    const failed: any = await CoParentService.createInvite(
      'space-1', owner.id, 'selhani@example.cz', 'LAWYER',
      { sendEmail: async () => { throw new Error('SMTP down'); } },
    );
    assert.equal(failed.emailSent, false);
    assert.equal(failed.emailSkipped, 'send-failed');
    assert.equal(fake.invites.filter((i) => i.status === 'PENDING').length, 2);
  } finally {
    for (const k of smtpKeys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
});

test('čekající pozvánky: kód vidí člen (seznam i dashboard), cizí ne', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  const invite: any = await CoParentService.createInvite(
    'space-1', owner.id, 'cekajici@example.cz', 'FATHER',
    { sendEmail: async () => ({ sent: false, skipped: 'smtp-not-configured' }) },
  );

  const pending: any[] = await CoParentSharingService.listPendingInvites('space-1', member.id) as any[];
  assert.equal(pending.length, 1);
  assert.equal(pending[0].code, undefined, 'seznam čekajících kód neukazuje');

  const dash: any = await CoParentService.getDashboard('space-1', member.id);
  assert.equal(dash.pendingInvites.length, 1);
  assert.equal(dash.pendingInvites[0].code, undefined, 'dashboard kód čekající pozvánky neukazuje');

  await assert.rejects(
    () => CoParentSharingService.listPendingInvites('space-1', stranger.id),
    /Nejste členem/,
  );
  await assert.rejects(
    () => CoParentService.getDashboard('space-1', stranger.id),
    /Nejste členem/,
  );
});

test('e-mail builder: kód, platnost, odkaz a escapování', () => {
  const mail = buildCoParentInviteEmail({
    code: 'CP-ABCDEF123456',
    roleLabel: 'Mediátor <script>alert(1)</script>',
    expiresAt: new Date('2026-12-21T18:00:00Z'),
    inviterName: 'Jiří <img src=x onerror=alert(1)>',
  });
  assert.match(mail.subject, /Pozvánka do CoParent/);
  assert.ok(mail.text.includes('CP-ABCDEF123456'));
  assert.match(mail.text, /48 hodin/);
  assert.ok(mail.text.includes('https://tatovacesta.cz/coparent-hub'));
  assert.match(mail.text, /propojený Google\/Microsoft/);
  assert.ok(mail.html.includes('CP-ABCDEF123456'));
  assert.ok(!mail.html.includes('<script>'), 'role escapovaná');
  assert.ok(!mail.html.includes('<img'), 'jméno zvoucího escapované');
  assert.ok(mail.html.includes('&lt;script&gt;'));
});

test('UI a texty: kód viditelný, pravdivý emailSent, žádné „e-mail se neodesílá“', () => {
  const modal = read('src/components/coparent/InviteModal.tsx');
  assert.match(modal, /emailSent/);
  assert.match(modal, /odeslali e-mailem/);
  assert.match(modal, /E-mail se nepodařilo odeslat/);
  for (const role of ['PARENT', 'FATHER', 'MOTHER', 'MEDIATOR', 'LAWYER']) {
    assert.ok(modal.includes(`value="${role}"`), `výběr role ${role}`);
  }

  const settings = read('src/pages/portal/coparent/SettingsSection.tsx');
  assert.match(settings, /jednorázově/); assert.ok(!settings.includes('{inv.code}'));
  assert.match(settings, /font-mono/);
  assert.match(settings, /select-all/);
  assert.match(settings, /Kopírovat kód/);

  const overview = read('src/pages/portal/coparent/OverviewSection.tsx');
  assert.match(overview, /jednorázově/); assert.ok(!overview.includes('i.code'));


  for (const file of [
    'src/components/coparent/InviteModal.tsx',
    'src/pages/portal/coparent/SettingsSection.tsx',
    'src/pages/portal/coparent/OverviewSection.tsx',
    'docs/coparent-oba-rodice-sdileni.md',
  ]) {
    const content = read(file);
    assert.ok(!content.includes('e-mail se automaticky neodesílá'), `${file}: zastaralý text pryč`);
    assert.ok(!content.includes('předejte druhému rodiči sami'), `${file}: zastaralý text pryč`);
  }

  assert.match(read('src/config/changelog.ts'), /CoParent pozvánky chodí pozvanému e-mailem/);
  assert.match(read('src/config/userManual.ts'), /pozvánka s kódem mu přijde e-mailem/);
  assert.match(read('docs/coparent-oba-rodice-sdileni.md'), /emailSent/);
});
