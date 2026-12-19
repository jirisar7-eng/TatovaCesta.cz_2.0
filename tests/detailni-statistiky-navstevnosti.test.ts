import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { computeDetailedStats, parseUserAgent, serviceForEvent } from '../src/services/analyticsDetailed';
import { analyticsService } from '../src/services/analyticsService';

const now = new Date('2026-12-19T12:00:00');
const ev = (id: string, sessionId: string, eventType: string, route: string, timestamp: string, extra: any = {}) => ({
  id, sessionId, eventType, route, timestamp, createdAt: timestamp, isAnonymous: !extra.userId, metadata: {}, ...extra,
});

describe('Detailní statistiky návštěvnosti a služeb', () => {
  const events: any[] = [
    ev('p1','old','page_view','/','2026-12-10T10:00:00'),
    ev('1','s1','page_view','/','2026-12-19T09:00:00',{metadata:{device:'Mobil',browser:'Chrome',os:'Android',source:'google.com',language:'cs',utmCampaign:'vanoce'}}),
    ev('2','s1','page_view','/kalkulacka-vyzivneho','2026-12-19T09:01:00',{metadata:{device:'Mobil',browser:'Chrome',os:'Android',source:'google.com'}}),
    ev('3','s1','feature_open','/kalkulacka-vyzivneho','2026-12-19T09:01:10',{featureId:'alimony_calculator'}),
    ev('4','s1','feature_complete','/kalkulacka-vyzivneho','2026-12-19T09:03:00',{featureId:'alimony_calculator'}),
    ev('5','s2','page_view','/muj-pripad','2026-12-19T10:00:00',{userId:'u1',metadata:{device:'Počítač',browser:'Firefox',os:'Windows',source:'Přímá návštěva'}}),
    ev('6','s2','search','/wiki','2026-12-19T10:02:00',{userId:'u1',metadata:{query:'péče'}}),
    ev('7','s2','document_download','/dokumenty','2026-12-19T10:03:00',{userId:'u1'}),
    ev('8','s3','page_view','/krizova-pomoc','2026-12-18T11:00:00'),
  ];

  it('počítá návštěvy, stránky, bounce a porovnání období', () => {
    const d = computeDetailedStats(events, 'today', now);
    assert.equal(d.totals.sessions, 2);
    assert.equal(d.totals.pageViews, 3);
    assert.equal(d.totals.events, 7);
    assert.equal(d.totals.registeredSessions, 1);
    assert.equal(d.totals.anonymousSessions, 1);
    assert.equal(d.daily.length, 1);
    assert.equal(d.peakHour?.hour, 9);
    assert.ok(d.comparison.sessions > 0);
  });

  it('mapuje trasy a nástroje na služby včetně dokončení', () => {
    const d = computeDetailedStats(events, 'today', now);
    const calc = d.services.find((s) => s.id === 'alimony');
    assert.equal(calc?.sessions, 1);
    assert.equal(calc?.opens, 1);
    assert.equal(calc?.completions, 1);
    assert.equal(calc?.completionRate, 100);
    assert.equal(d.services.find((s) => s.id === 'my_case')?.sessions, 1);
    assert.equal(serviceForEvent(ev('x','s','page_view','/clanky/test','2026-12-19T09:00:00') as any).id, 'news');
  });

  it('rozpadá zařízení, prohlížeče, systémy a zdroje bez PII', () => {
    const d = computeDetailedStats(events, 'today', now);
    assert.equal(d.devices.find((x) => x.label === 'Mobil')?.sessions, 1);
    assert.equal(d.browsers.find((x) => x.label === 'Firefox')?.sessions, 1);
    assert.equal(d.sources.find((x) => x.label === 'google.com')?.sessions, 1);
    assert.equal(d.campaigns[0].label, 'vanoce');
    assert.deepEqual(parseUserAgent('Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537'), { device: 'Mobil', browser: 'Chrome', os: 'Android' });
  });

  it('server ukládá jen kategorie zařízení a zdroje, ne citlivá metadata', async () => {
    const recorded = await analyticsService.recordEvent({
      sessionId: 'sess-detailed-test', eventType: 'page_view', route: '/',
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Version/17 Safari/604',
      metadata: { source: 'facebook.com', utmCampaign: 'test', password: 'secret', childName: 'Jan' },
    });
    assert.equal(recorded.metadata?.device, 'Mobil');
    assert.equal(recorded.metadata?.browser, 'Safari');
    assert.equal(recorded.metadata?.os, 'iOS');
    assert.equal(recorded.metadata?.source, 'facebook.com');
    assert.equal(recorded.metadata?.password, undefined);
    assert.equal(recorded.metadata?.childName, undefined);
  });

  it('administrace má detailní záložku a API je jen pro adminy', () => {
    const ui = fs.readFileSync('src/components/admin/analytics/AnalyticsDetailedTab.tsx', 'utf8');
    const routes = fs.readFileSync('src/routes/analyticsRoutes.ts', 'utf8');
    const client = fs.readFileSync('src/lib/analyticsClient.ts', 'utf8');
    assert.match(ui, /Co lidé používají/);
    assert.match(ui, /Odkud lidé přicházejí/);
    assert.match(routes, /admin\/detailed.*requireAuth.*requireRole\('ADMIN'\)/s);
    assert.match(client, /utm_campaign/);
    assert.match(client, /document\.referrer/);
  });
});
