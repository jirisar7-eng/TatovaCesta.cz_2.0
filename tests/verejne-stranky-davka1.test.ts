import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');

describe('Veřejné stránky – dávka 1 (18. 12. 2026)', () => {
  test('příběhy: formulář skutečně odesílá na story-submission, úspěch až po 2xx, chyba viditelná', () => {
    const view = read('src/components/public/community/CaseStoriesView.tsx');
    assert.ok(view.includes("apiFetch('/api/system/story-submission'"));
    assert.ok(view.includes('if (!res.ok)'));
    assert.ok(view.indexOf('if (!res.ok)') < view.indexOf('setIsSubmitted(true)'),
      'úspěch se nesmí zobrazit před ověřením odpovědi serveru');
    assert.ok(view.includes('setSubmitError'), 'chyba odeslání musí být viditelná');
    assert.ok(view.includes('role="alert"'));
  });

  test('příběhy: endpoint validuje, má rate limit, bez DB 503 a ukládá STORY_SUBMISSION', () => {
    const route = read('src/routes/system.ts');
    const start = route.indexOf("router.post('/story-submission'");
    assert.ok(start >= 0);
    const block = route.slice(start, route.indexOf("router.post(['/webhook-deploy'", start));
    assert.ok(block.includes('publicWriteRateLimiter'));
    assert.ok(block.includes('status(503)'), 'bez DB fail-closed, ne falešný úspěch');
    assert.ok(block.includes("formId: 'STORY_SUBMISSION'"));
    assert.ok(block.includes('anonymityConsent !== true'));
    assert.ok(block.includes('cleanSummary.length > 5000'));
  });

  test('příběhy: označeny jako modelové/ilustrační, ne reálné/skutečné', () => {
    const view = read('src/components/public/community/CaseStoriesView.tsx');
    assert.ok(view.includes('Modelové / ilustrační kazuistiky'));
    assert.ok(view.includes('nejde o záznamy konkrétních osob'));
    assert.ok(!view.includes('Reálné anonymizované'));
    assert.ok(!view.includes('Skutečné příběhy'));
  });

  test('dobrovolníci: bez DB 503 místo 201, validace délek, rate limiter, neloguje e-mail', () => {
    const route = read('src/routes/adminSystemRoutes.ts');
    const start = route.indexOf("router.post('/api/volunteers'");
    assert.ok(start >= 0);
    const block = route.slice(start, route.indexOf('// --- DNS MANAGEMENT', start));
    assert.ok(block.includes('publicWriteRateLimiter'));
    assert.ok(block.includes('status(503)'));
    assert.ok(block.indexOf('status(503)') < block.indexOf('status(201)'),
      '201 až po skutečném uložení');
    assert.ok(block.includes('cleanName.length > 200'));
    assert.ok(block.includes('cleanMotivation.length > 5000'));
    assert.ok(block.includes('acceptedGDPR !== true'));
    assert.ok(!/console\.log\([^)]*email/.test(block), 'e-mail se nesmí logovat');
  });

  test('fórum: PII kontrola serverově pro vlákna i odpovědi', () => {
    const route = read('src/routes/forumRoutes.ts');
    assert.ok(route.includes('const detectSensitiveData'));
    assert.ok(route.includes('detectSensitiveData(title)'), 'kontrola nového vlákna');
    assert.ok(route.includes('detectSensitiveData(postText)'), 'kontrola odpovědi');
  });

  test('fórum: error state s retry a modal s max-h overflow', () => {
    const view = read('src/components/public/community/ForumView.tsx');
    assert.ok(view.includes('loadError'));
    assert.ok(view.includes('setLoadError('));
    assert.ok(view.includes('Zkusit znovu'));
    assert.ok(view.includes('onClick={() => fetchThreads()}'));
    assert.ok(view.includes('max-h-[90vh] overflow-y-auto'), 'modal musí být rolovatelný');
  });

  test('SupportInterestModal: interestType se synchronizuje při otevření', () => {
    const modal = read('src/components/support/SupportInterestModal.tsx');
    assert.ok(modal.includes('useEffect'));
    assert.ok(modal.includes('interestType: defaultInterest'));
    assert.ok(modal.includes('[isOpen, defaultInterest]'));
  });

  test('SupportView: CTA mentora nevede na /poradna a sliby jsou změkčené', () => {
    const view = read('src/components/public/community/SupportView.tsx');
    assert.ok(!view.includes("'/poradna'"));
    assert.ok(view.includes("onNavigate('/kontakt')"));
    assert.ok(view.includes("onNavigate('/dobrovolnictvi')"));
    assert.ok(!view.includes('s garancí Kodexu'));
    assert.ok(!view.includes('garanci etického přístupu'));
    assert.ok(view.includes('nelze ji zaručit') || view.includes('nelze zaručit'));
  });
});
