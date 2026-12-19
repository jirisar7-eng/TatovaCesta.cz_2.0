import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { CoParentService, sortSpacesForUser } from '../src/services/coparentService';
import { CoParentSharingService } from '../src/services/coparentSharing';
import { setPrismaClientForTest } from '../src/db/prisma';

// CoParent oba rodiče + sdílení obsahu (19. 12. 2026):
// - druhý rodič po přijetí pozvánky skončí ve sdíleném prostoru, ne ve
//   svém vlastním prázdném (výběr aktivního prostoru),
// - pozvánku lze přijmout i propojeným Google/Microsoft e-mailem,
// - pozvat sám sebe / stávajícího člena nejde, čekající pozvánky jdou
//   vidět a zneplatnit, člena jde odebrat / prostor opustit,
// - děti, kalendář, předání, věci, denní záznamy a dokumenty se ukládají
//   do sdíleného prostoru a vidí je oba rodiče, cizí ne.
// Runtime proti živé DB je NOT_VERIFIED; tady běží služby nad fake delegáty.

const read = (p: string) => fs.readFileSync(p, 'utf8');

const father = { id: 'otec-1', name: 'Otec', email: 'otec@example.cz' } as any;
const mother = { id: 'matka-1', name: 'Matka', email: 'matka@example.cz' } as any;
const stranger = { id: 'cizi-1', name: 'Cizí', email: 'cizi@example.cz' } as any;

function makeFakeDb() {
  const users: Record<string, any> = {
    [father.id]: { ...father, googleEmail: 'otec.google@example.cz', microsoftEmail: null },
    [mother.id]: { ...mother, googleEmail: 'matka.google@example.cz', microsoftEmail: null },
    [stranger.id]: { ...stranger, googleEmail: null, microsoftEmail: null },
  };
  const shared: any = {
    id: 'space-shared', title: 'Spolurodičovský prostor', conflictMode: 'COOPERATION',
    ownerId: father.id, createdAt: new Date('2026-12-10T10:00:00Z'),
    members: [
      { id: 'm-otec', spaceId: 'space-shared', userId: father.id, role: 'FATHER', user: users[father.id] },
      { id: 'm-matka', spaceId: 'space-shared', userId: mother.id, role: 'MOTHER', user: users[mother.id] },
    ],
    children: [], events: [], handovers: [], expenses: [], requests: [],
    messages: [], agreements: [], documents: [], items: [], dailyUpdates: [], auditLogs: [],
  };
  // Matčin vlastní prázdný prostor, založený před přijetím pozvánky.
  const ownEmpty: any = {
    id: 'space-own', title: 'Spolurodičovský prostor', conflictMode: 'COOPERATION',
    ownerId: mother.id, createdAt: new Date('2026-12-01T10:00:00Z'),
    members: [{ id: 'm-own', spaceId: 'space-own', userId: mother.id, role: 'PARENT', user: users[mother.id] }],
    children: [], events: [], handovers: [], expenses: [], requests: [],
    messages: [], agreements: [], documents: [], items: [], dailyUpdates: [], auditLogs: [],
  };
  const spaces = [ownEmpty, shared];
  const invites: any[] = [];
  const auditLogs: any[] = [];
  let seq = 0;
  const byId = (id: string) => spaces.find((s) => s.id === id) || null;

  const collection = (key: string) => ({
    create: async ({ data }: any) => {
      const row = { id: `${key}-${++seq}`, createdAt: new Date(), ...data };
      byId(data.spaceId)?.[key].push(row);
      return row;
    },
    findUnique: async ({ where }: any) =>
      spaces.flatMap((s) => s[key]).find((r: any) => r.id === where.id) || null,
  });

  const db: any = {
    user: {
      findUnique: async ({ where }: any) => users[where.id] || null,
    },
    coParentSpace: {
      findUnique: async ({ where }: any) => byId(where.id),
      findMany: async ({ where }: any) => {
        const userId = where.OR[0].ownerId;
        return spaces.filter((s) => s.ownerId === userId
          || s.members.some((m: any) => m.userId === userId));
      },
      create: async ({ data }: any) => {
        const space = {
          id: `space-new-${++seq}`, ...data, createdAt: new Date(),
          members: (data.members?.create || []).map((m: any, i: number) => ({ id: `m-new-${i}`, ...m })),
          children: [], documents: [],
        };
        spaces.push(space);
        return space;
      },
      update: async ({ where, data }: any) => Object.assign(byId(where.id), data),
    },
    coParentMember: {
      findFirst: async ({ where }: any) =>
        byId(where.spaceId)?.members.find((m: any) => m.userId === where.userId) || null,
      findMany: async ({ where }: any) => byId(where.spaceId)?.members || [],
      create: async ({ data }: any) => {
        const m = { id: `m-${++seq}`, ...data, user: users[data.userId] };
        byId(data.spaceId)?.members.push(m);
        return m;
      },
      delete: async ({ where }: any) => {
        for (const s of spaces) {
          const i = s.members.findIndex((m: any) => m.id === where.id);
          if (i >= 0) return s.members.splice(i, 1)[0];
        }
        throw new Error('not found');
      },
    },
    coParentInvite: {
      count: async () => 0,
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
    coParentChild: collection('children'),
    coParentEvent: collection('events'),
    coParentHandover: collection('handovers'),
    coParentItem: collection('items'),
    coParentDailyUpdate: collection('dailyUpdates'),
    coParentDocument: collection('documents'),
    coParentAuditLog: {
      create: async ({ data }: any) => { auditLogs.push(data); return { id: `log-${++seq}`, ...data }; },
    },
  };
  return { db, spaces, shared, ownEmpty, invites, auditLogs, users };
}

test('aktivní prostor: sdílený prostor obou rodičů má přednost před vlastním prázdným', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);

  const sorted = sortSpacesForUser([fake.ownEmpty, fake.shared]);
  assert.equal(sorted[0].id, 'space-shared');

  // Matka má vlastní prázdný (starší) i sdílený prostor — aktivní je sdílený.
  const active: any = await CoParentService.getOrCreateSpace(mother);
  assert.equal(active.id, 'space-shared');

  // Výslovná volba prostoru se respektuje, cizí prostor se neprozradí.
  const chosen: any = await CoParentService.getOrCreateSpace(mother, 'space-own');
  assert.equal(chosen.id, 'space-own');
  const foreign: any = await CoParentService.getOrCreateSpace(stranger, 'space-shared');
  assert.notEqual(foreign.id, 'space-shared', 'cizí prostor nesmí být vrácen');

  const list: any[] = await CoParentService.listSpaces(mother.id) as any[];
  assert.equal(list.length, 2);
  assert.equal(list[0].id, 'space-shared');
  assert.equal(list[0].shared, true);
  assert.equal(list[0].memberCount, 2);
});

test('pozvánka: propojený Google e-mail, ne sám sebe, ne stávajícího člena', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);

  await assert.rejects(
    () => CoParentService.createInvite('space-shared', father.id, 'otec.google@example.cz'),
    /sami sebe/,
  );
  await assert.rejects(
    () => CoParentService.createInvite('space-shared', father.id, 'matka@example.cz'),
    /už je členem/,
  );
  await assert.rejects(
    () => CoParentService.createInvite('space-shared', father.id, 'matka.google@example.cz'),
    /už je členem/,
  );

  // Nový rodič pozvaný na Google e-mail, účet má hlavní e-mail jiný.
  const invite: any = await CoParentService.createInvite('space-shared', father.id, 'babicka.google@example.cz', 'MEDIATOR');
  fake.users['babicka-1'] = {
    id: 'babicka-1', name: 'Babička', email: 'babicka@example.cz',
    googleEmail: 'babicka.google@example.cz', microsoftEmail: null,
  };
  const accepted = await CoParentService.acceptInvite(invite.code,
    { id: 'babicka-1', name: 'Babička', email: 'babicka@example.cz' } as any);
  assert.equal(accepted.spaceId, 'space-shared');
  assert.equal(accepted.role, 'MEDIATOR');
  assert.ok(fake.shared.members.some((m: any) => m.userId === 'babicka-1'));
});

test('čekající pozvánky s kódem jen pro člena, zneplatnění a odebrání člena', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);

  const invite: any = await CoParentService.createInvite('space-shared', father.id, 'novy@example.cz');
  const pending: any[] = await CoParentSharingService.listPendingInvites('space-shared', mother.id) as any[];
  assert.equal(pending.length, 1);
  assert.equal(pending[0].email, 'novy@example.cz');
  assert.equal(pending[0].code, undefined, 'kód čekající pozvánky se znovu neukazuje (jen hash v DB)');
  await assert.rejects(
    () => CoParentSharingService.listPendingInvites('space-shared', stranger.id),
    /Nejste členem/,
  );

  await CoParentSharingService.revokeInvite('space-shared', mother.id, invite.id);
  assert.equal((await CoParentSharingService.listPendingInvites('space-shared', father.id) as any[]).length, 0);
  await assert.rejects(
    () => CoParentService.acceptInvite(invite.code, { id: 'u-novy', name: 'Nový', email: 'novy@example.cz' } as any),
    /již byla využita|zneplatněna/,
  );

  // Matka nemůže odebrat otce (vlastníka) ani cizího člena; otec může odebrat matku.
  await assert.rejects(
    () => CoParentSharingService.removeMember('space-shared', mother.id, father.id),
    /Vlastníka/,
  );
  await CoParentSharingService.removeMember('space-shared', father.id, mother.id);
  assert.ok(!fake.shared.members.some((m: any) => m.userId === mother.id));
  await assert.rejects(
    () => CoParentService.getDashboard('space-shared', mother.id),
    /Nejste členem/,
  );
});

test('sdílený obsah: oba rodiče přidávají a vidí, cizí ne', async () => {
  const fake = makeFakeDb();
  setPrismaClientForTest(fake.db);
  const spaceId = 'space-shared';

  const child: any = await CoParentSharingService.addChild(spaceId, mother.id,
    { firstName: 'Ema', lastName: 'Nováková', birthDate: '2020-05-01' });
  await CoParentSharingService.createEvent(spaceId, father.id,
    { title: 'Kontrola u lékaře', startDate: '2026-12-22T10:00:00', category: 'DOCTOR' });
  const handover: any = await CoParentSharingService.createHandover(spaceId, mother.id,
    { scheduledAt: '2026-12-23T16:00:00', location: 'Před školou', status: 'COMPLETED', notes: 'V pořádku.' });
  assert.equal(handover.spaceId, spaceId, 'předání patří do sdíleného prostoru, ne do osobních incidentů');
  await CoParentSharingService.createItem(spaceId, father.id,
    { name: 'Aktovka', location: 'U tatínka', holderId: father.id });
  await CoParentSharingService.createDailyUpdate(spaceId, mother.id,
    { childId: child.id, mood: 'HAPPY', schoolNotes: 'Ve škole dobře.' });
  await CoParentSharingService.createDocument(spaceId, father.id,
    { title: 'Rozsudek', fileUrl: 'https://example.cz/rozsudek.pdf', category: 'COURT_ORDER' });

  // Oba rodiče vidí vše v dashboardu.
  for (const parent of [father, mother]) {
    const dash: any = await CoParentService.getDashboard(spaceId, parent.id);
    assert.equal(dash.children.length, 1);
    assert.equal(dash.events.length, 1);
    assert.equal(dash.handovers.length, 1);
    assert.equal(dash.items.length, 1);
    assert.equal(dash.dailyUpdates.length, 1);
    assert.equal(dash.documents.length, 1);
    assert.equal(dash.members.length, 2);
  }

  // Cizí uživatel nic přidat nemůže.
  await assert.rejects(() => CoParentSharingService.addChild(spaceId, stranger.id, { firstName: 'X', lastName: 'Y' }), /Nejste členem/);
  await assert.rejects(() => CoParentSharingService.createEvent(spaceId, stranger.id, { title: 'X', startDate: '2026-12-22T10:00:00' }), /Nejste členem/);
  await assert.rejects(() => CoParentSharingService.createHandover(spaceId, stranger.id, { scheduledAt: '2026-12-23T16:00:00', location: 'X' }), /Nejste členem/);
  await assert.rejects(() => CoParentSharingService.createItem(spaceId, stranger.id, { name: 'X' }), /Nejste členem/);
  await assert.rejects(() => CoParentSharingService.createDailyUpdate(spaceId, stranger.id, { childId: child.id, schoolNotes: 'x' }), /Nejste členem/);
  await assert.rejects(() => CoParentSharingService.createDocument(spaceId, stranger.id, { title: 'X' }), /Nejste členem/);

  // Validace: dítě z jiného prostoru, držitel věci mimo prostor, nebezpečný odkaz.
  await assert.rejects(
    () => CoParentSharingService.createDailyUpdate(spaceId, father.id, { childId: 'cizi-dite', schoolNotes: 'x' }),
    /nepatří do tohoto prostoru/,
  );
  await assert.rejects(
    () => CoParentSharingService.createItem(spaceId, father.id, { name: 'X', holderId: stranger.id }),
    /jen člen prostoru/,
  );
  await assert.rejects(
    () => CoParentSharingService.createDocument(spaceId, father.id, { title: 'X', fileUrl: 'javascript:alert(1)' }),
    /https/,
  );
});

test('UI: pozvání z přehledu, přepínač prostorů, sdílené formuláře', () => {
  const overview = read('src/pages/portal/coparent/OverviewSection.tsx');
  assert.match(overview, /Rodiče v tomto prostoru/);
  assert.match(overview, /Pozvat druhého rodiče/);
  assert.match(overview, /pendingInvites/);

  const settings = read('src/pages/portal/coparent/SettingsSection.tsx');
  assert.match(settings, /Vaše prostory/);
  assert.match(settings, /switchSpace/);
  assert.match(settings, /Pozvánky čekající na přijetí/);
  assert.match(settings, /handleRemoveMember/);

  const hook = read('src/pages/portal/coparent/useCoParent.ts');
  assert.match(hook, /coparent_space_id/);
  assert.match(hook, /selectSpace\(data\.spaceId\)/, 'po přijetí pozvánky přepnout na sdílený prostor');
  assert.match(hook, /\/api\/coparent\/handovers/, 'předání do sdíleného prostoru');
  assert.ok(!hook.includes("apiFetch('/api/incidents', {\n        method: 'POST'"),
    'nové předání se nesmí ukládat do osobních incidentů');
  for (const path of ['/api/coparent/children', '/api/coparent/events', '/api/coparent/items',
    '/api/coparent/daily-updates', '/api/coparent/documents', '/api/coparent/spaces']) {
    assert.ok(hook.includes(path), `hook musí volat ${path}`);
  }

  const children = read('src/pages/portal/coparent/ChildrenCalendarSection.tsx');
  assert.match(children, /Přidat dítě do sdíleného prostoru/);
  assert.match(children, /sdíleného kalendáře/);
  const docs = read('src/pages/portal/coparent/DocumentsItemsDailySection.tsx');
  assert.match(docs, /Sdílet dokument s druhým rodičem/);
  assert.match(docs, /Evidovat věc dítěte/);
  assert.match(docs, /denní záznam pro druhého rodiče/);
  const handovers = read('src/pages/portal/coparent/HandoversSection.tsx');
  assert.match(handovers, /Sdílené záznamy prostoru \(vidí oba rodiče\)/);
  assert.match(handovers, /Starší osobní záznamy \(vidíte jen vy\)/);

  const routes = read('src/routes/coparentRoutes.ts');
  for (const route of ["'/spaces'", "'/children'", "'/events'", "'/handovers'",
    "'/items'", "'/daily-updates'", "'/documents'", "'/invite/pending'",
    "'/invite/revoke'", "'/members/remove'"]) {
    assert.ok(routes.includes(route), `routa ${route} musí existovat`);
  }
});
