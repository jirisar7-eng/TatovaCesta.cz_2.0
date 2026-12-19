import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { EXPERIMENTAL_FEATURES, getFeatureStatusStats } from '../src/config/experimentalFeatures';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('Experimentální Lab — pravdivost stavů a odkazů', () => {
  it('statistiky sedí s registrem a součet je 50', () => {
    const stats = getFeatureStatusStats();
    assert.equal(stats.total, 50);
    assert.equal(stats.ready + stats.beta + stats.experiment + stats.planned + stats.error, 50);
    // Po auditu 19. 12. 2026: READY jen ověřené veřejné funkce,
    // zbytek BETA/EXPERIMENT/PLANNED podle skutečného stavu.
    assert.deepEqual(
      { ready: stats.ready, beta: stats.beta, experiment: stats.experiment, planned: stats.planned },
      { ready: 15, beta: 28, experiment: 6, planned: 1 }
    );
  });

  it('každá trasa /experimenty/<id> odpovídá existujícímu id (detail se zapojuje v administraci)', () => {
    const ids = new Set(EXPERIMENTAL_FEATURES.map((f) => f.id));
    for (const f of EXPERIMENTAL_FEATURES) {
      if (f.route.startsWith('/experimenty/')) {
        assert.ok(ids.has(f.route.replace('/experimenty/', '')), `${f.id} -> ${f.route}`);
      }
    }
    const dashboard = read('src/components/admin/AdminDashboard.tsx');
    assert.match(dashboard, /ExperimentDetailView/);
    assert.match(dashboard, /experimenty\\\/\(\[a-z0-9-\]\+\)/);
  });

  it('žádná karta neslibuje mrtvou komponentu, šifrování ani offline synchronizaci', () => {
    const all = EXPERIMENTAL_FEATURES.map(
      (f) => `${f.name} ${f.description} ${f.implementationNote.works.join(' ')} ${f.implementationNote.technicalDetails || ''}`
    ).join('\n');
    assert.doesNotMatch(all, /SynthesisProjectControlCenter/);
    assert.doesNotMatch(all, /šifrovan/i);
    assert.doesNotMatch(all, /Offline vault/i);
    assert.doesNotMatch(all, /Neměnný auditní/);
    assert.doesNotMatch(all, /Stovky zodpovězených/);
    assert.doesNotMatch(all, /Oficiální výpočet/);
  });

  it('sandbox detailu nic neodesílá a netvrdí serverovou validaci', () => {
    const detail = read('src/components/experimental/views/ExperimentDetailView.tsx');
    assert.match(detail, /Nic se neodeslalo na server/);
    assert.doesNotMatch(detail, /validován klientskou vrstvou/);
    assert.doesNotMatch(detail, /fetch\(/);
  });

  it('mrtvé komponenty laboratoře jsou odstraněné', () => {
    assert.equal(existsSync(new URL('../src/components/experimental/ComingSoonState.tsx', import.meta.url)), false);
    assert.equal(existsSync(new URL('../src/components/experimental/ExperimentalFeatureGate.tsx', import.meta.url)), false);
    assert.doesNotMatch(read('src/components/public/PublicPortal.tsx'), /ExperimentalLabPage|ExperimentDetailView/);
  });
});
