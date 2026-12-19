import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(f:string)=>fs.readFileSync(f,'utf8');

test('CRUD paths in UI match server routes',()=>{
  const h=read('src/pages/myCase/createMyCaseHandlers.ts');
  const r=read('src/routes/caseRoutes.ts');
  for(const [ui,route] of [
    ['/api/cases/children/${childId}',"router.put('/children/:childId'"],
    ['/api/cases/participants/${id}',"router.delete('/participants/:id'"],
    ['/api/cases/events/${eventId}',"router.delete('/events/:id'"],
    ['/api/cases/documents/${docId}',"router.delete('/documents/:id'"],
    ['/api/cases/tasks/${taskId}',"router.put('/tasks/:id'"],
    ['/api/cases/deadlines/${dlId}/toggle',"router.patch('/deadlines/:id/toggle'"],
    ['/api/cases/notes/${noteId}',"router.put('/notes/:id'"],
    ['/api/cases/evidence/${eviId}',"router.delete('/evidence/:id'"],
  ]){ assert.ok(h.includes(ui),ui); assert.ok(r.includes(route),route); }
  assert.ok(!h.includes('/children/${childId}`') || h.includes('/api/cases/children/'));
});

test('new case keeps entered data, no fabricated care',()=>{
  const core=read('src/services/clientCase/core.ts');
  assert.ok(core.includes('data.title')); assert.ok(core.includes('data.caseNumber'));
  assert.ok(core.includes('data.court')); assert.ok(core.includes('data.currentCareType || null'));
  assert.ok(!core.includes("title: 'Střídavá péče 7/7"));
  assert.ok(read('src/pages/myCase/CreateCaseForm.tsx').includes('Zatím nevyplněno'));
  assert.ok(!read('prisma/schema.prisma').includes('currentCareType String?  @default'));
});

test('documents require real stored file',()=>{
  const r=read('src/routes/caseRoutes.ts');
  assert.ok(r.includes('Chybí skutečný soubor')); assert.ok(r.includes('dokument nebyl uložen'));
  assert.ok(!r.includes('size = 150000')); assert.ok(!r.includes('using storage fallback'));
  assert.ok(read('src/services/clientCase/notesDocs.ts').includes('nemá skutečný uložený soubor'));
  assert.ok(!read('src/services/dbStore.ts').includes('case-demo-1'));
});

test('offline/security truthful, no default PIN',()=>{
  assert.ok(!read('src/hooks/useOfflineSync.ts').includes("|| '1234'"));
  assert.ok(read('src/components/case/OfflineVaultSyncTab.tsx').includes('jen konceptů podání'));
  assert.ok(read('src/pages/myCase/MyCaseHeader.tsx').includes('Offline trezor zamčen'));
  assert.ok(!read('src/components/case/CaseSecurityTab.tsx').includes('podepsané odkazy s časově'));
});

test('judgment import for own case without agent gate or fake storage',()=>{
  const r=read('src/routes/caseCareRoutes.ts');
  assert.ok(!r.includes("requireOrionAuth('ai.generate')"));
  assert.ok(r.includes('rozsudek nebyl uložen')); assert.ok(!r.includes('using fallback metadata'));
  const m=read('src/components/case/care/CareJudgmentImportModal.tsx');
  assert.ok(!m.includes('dispatchAgent')); assert.ok(m.includes('nic se neuloží bez potvrzení'));
});
