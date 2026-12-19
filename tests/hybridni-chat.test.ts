import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(f:string)=>fs.readFileSync(f,'utf8');
test('hybrid: instant AI truthfully labelled, not Sofie',()=>{
  const m=read('src/components/sofie/sofieChatModel.ts');
  assert.ok(m.includes('AI_PORTAL')); assert.ok(m.includes('není to Sofie'));
  assert.ok(m.includes('isComplexQuestion'));
  const w=read('src/components/sofie/SofieChatWindow.tsx');
  assert.ok(w.includes("apiFetch('/api/orion'")); assert.ok(w.includes('Předat Sofii'));
  assert.ok(w.includes("useState<ChatMode>('instant')")); assert.ok(w.includes('Hned — AI portálu'));
  assert.ok(w.includes('/api/sofie-chat/questions'));
});
test('AI prompts do not impersonate Sofie',()=>{
  for(const f of ['src/services/orion/orionControlPlane.ts','src/routes/aiRoutes.ts']){
    const s=read(f); assert.ok(!s.includes('Jsi Sofie,'),f); assert.ok(s.includes('nejsi Sofie/Muse'),f);
  }
});
test('queue retention sweep retained',()=>{
  assert.ok(read('src/services/sofieChatQueue.ts').includes('sweepExpiredQuestions'));
});
