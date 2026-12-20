import type { AnalyticsEvent, AnalyticsTimeRange, DetailedAnalyticsStats } from '../types';
import { FEATURE_LABELS } from './analyticsConstants';

export const SERVICE_CATALOG: { id: string; label: string; routes: string[]; features?: string[] }[] = [
  { id: 'home', label: 'Úvodní stránka', routes: ['/'] },
  { id: 'news', label: 'Novinky a články', routes: ['/novinky', '/clanky'] },
  { id: 'crisis', label: 'Krizová pomoc a SOS', routes: ['/krizova-pomoc', '/sos-plan'] },
  { id: 'legal_advice', label: 'Právní poradna a průvodci', routes: ['/pravni-poradna', '/ai-pruvodce', '/prava', '/agenda'] },
  { id: 'alimony', label: 'Kalkulačka výživného', routes: ['/kalkulacka-vyzivneho'], features: ['alimony_calculator'] },
  { id: 'my_case', label: 'Můj případ / osobní spis', routes: ['/muj-pripad', '/spis', '/portal/dokumenty'], features: ['my_case_dossier'] },
  { id: 'coparent', label: 'CoParent a BIFF komunikace', routes: ['/coparent-hub', '/portal/coparent', '/komunikace-biff'], features: ['coparent_hub'] },
  { id: 'care', label: 'Péče, kalendář a simulátor', routes: ['/pece', '/kalendar', '/simulator-predavani'], features: ['care_simulator'] },
  { id: 'documents', label: 'Dokumenty a formuláře', routes: ['/dokumenty', '/ai-formulare', '/pravni-dokumenty'], features: ['generator_podani'] },
  { id: 'judikatura', label: 'Judikatura', routes: ['/judikatura'], features: ['court_cases_db'] },
  { id: 'wiki', label: 'Právní wiki a FAQ', routes: ['/wiki', '/faq'], features: ['legal_wiki'] },
  { id: 'studies', label: 'Studie a státní statistiky', routes: ['/studie', '/studia', '/state-statistics', '/state-laws'], features: ['studies_search', 'state_statistics'] },
  { id: 'education', label: 'Kvízy a videotéka', routes: ['/kvizy', '/videoteka'], features: ['quizzes', 'videotheque'] },
  { id: 'community', label: 'Komunita, fórum a příběhy', routes: ['/forum', '/pribehy'] },
  { id: 'subjects', label: 'Mapa a registr subjektů', routes: ['/mapa-subjektu', '/registr-subjektu'] },
  { id: 'ai', label: 'AI asistent Sofie', routes: ['/ai-asistent', '/ai-case-manager', '/ai-context', '/ai-simulator'], features: ['judgment_parser'] },
  { id: 'profile', label: 'Profil a účet', routes: ['/portal/profil', '/portal/zabezpeceni', '/login', '/registrace'] },
  { id: 'partners', label: 'Partneři a podpora', routes: ['/partneri', '/podporte-nas'] },
  { id: 'volunteers', label: 'Dobrovolníci', routes: ['/dobrovolnici', '/dobrovolnictvi', '/kodex-dobrovolnika'], features: ['volunteer_agreement'] },
  { id: 'admin', label: 'Administrace', routes: ['/administrace', '/admin', '/ai-admin'] },
  { id: 'about', label: 'O projektu a kontakt', routes: ['/o-projektu', '/o-nas', '/kontakt', '/cesta-zakladatele', '/moje-cesta-zakladatele', '/user-manual', '/sitemap', '/aktivita-portalu'] },
];

export function serviceForEvent(e: AnalyticsEvent) {
  if (e.featureId) {
    const byFeature = SERVICE_CATALOG.find((s) => s.features?.includes(e.featureId!));
    if (byFeature) return byFeature;
  }
  const route = (e.route || '/').split('?')[0];
  return SERVICE_CATALOG.find((s) => s.routes.some((r) => (r === '/' ? route === '/' : route === r || route.startsWith(r + '/'))))
    || { id: 'other', label: 'Ostatní stránky', routes: [] };
}

export function parseUserAgent(ua?: string | null) {
  const s = ua || '';
  const device = /iPad|Tablet/i.test(s) ? 'Tablet' : /Mobi|Android|iPhone/i.test(s) ? 'Mobil' : s ? 'Počítač' : 'Neznámé';
  const browser = /Edg\//i.test(s) ? 'Edge' : /OPR\/|Opera/i.test(s) ? 'Opera' : /Firefox\//i.test(s) ? 'Firefox'
    : /Chrome\/|Chromium\//i.test(s) ? 'Chrome' : /Safari\//i.test(s) ? 'Safari' : s ? 'Jiný prohlížeč' : 'Neznámý';
  const os = /Android/i.test(s) ? 'Android' : /iPhone|iPad|iOS/i.test(s) ? 'iOS' : /Windows/i.test(s) ? 'Windows'
    : /Mac OS/i.test(s) ? 'macOS' : /Linux/i.test(s) ? 'Linux' : s ? 'Jiný systém' : 'Neznámý';
  return { device, browser, os };
}

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : null);
const change = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : cur === 0 ? 0 : null);
const visitorId = (e: AnalyticsEvent) => e.userId || `session:${e.sessionId}`;
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function breakdown(events: AnalyticsEvent[], key: string, skipUnknown = false) {
  const map = new Map<string, Set<string>>();
  for (const e of events) {
    if (skipUnknown && !e.metadata?.[key]) continue;
    const value = String(e.metadata?.[key] || 'Neznámé');
    if (!map.has(value)) map.set(value, new Set());
    map.get(value)!.add(e.sessionId);
  }
  const total = new Set(events.map((e) => e.sessionId)).size;
  return [...map].map(([label, sessions]) => ({ label, sessions: sessions.size, share: pct(sessions.size, total) }))
    .sort((a, b) => b.sessions - a.sessions).slice(0, 12);
}

function totals(events: AnalyticsEvent[]) {
  const sessions = new Map<string, AnalyticsEvent[]>();
  for (const e of events) sessions.set(e.sessionId, [...(sessions.get(e.sessionId) || []), e]);
  const pageViews = events.filter((e) => e.eventType === 'page_view').length;
  let bounces = 0; let duration = 0; let durationSessions = 0;
  for (const list of sessions.values()) {
    if (list.filter((e) => e.eventType === 'page_view').length <= 1) bounces++;
    const times = list.map((e) => +new Date(e.timestamp)).sort((a, b) => a - b);
    if (times.length > 1) { duration += Math.min(1800, (times[times.length - 1] - times[0]) / 1000); durationSessions++; }
  }
  return {
    sessions: sessions.size, visitors: new Set(events.map(visitorId)).size, pageViews, events: events.length,
    bounceRate: pct(bounces, sessions.size), avgPagesPerSession: sessions.size ? Math.round((pageViews / sessions.size) * 100) / 100 : null,
    avgSessionSeconds: durationSessions ? Math.round(duration / durationSessions) : null,
  };
}

export function computeDetailedStats(all: AnalyticsEvent[], range: AnalyticsTimeRange = '30d', now = new Date()): DetailedAnalyticsStats {
  const sorted = [...all].sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp));
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = range === 'today' ? 1 : range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const start = range === 'all' && sorted.length ? new Date(sorted[0].timestamp) : new Date(startToday.getTime() - (days - 1) * 864e5);
  const span = Math.max(864e5, now.getTime() - start.getTime());
  const prevStart = new Date(start.getTime() - span);
  const current = sorted.filter((e) => +new Date(e.timestamp) >= start.getTime());
  const previous = sorted.filter((e) => { const t = +new Date(e.timestamp); return t >= prevStart.getTime() && t < start.getTime(); });
  const before = sorted.filter((e) => +new Date(e.timestamp) < start.getTime());
  const cur = totals(current); const prev = totals(previous);
  const seenBefore = new Set(before.map(visitorId));
  const curVisitors = new Set(current.map(visitorId));
  const returning = [...curVisitors].filter((v) => seenBefore.has(v)).length;

  const dailyMap = new Map<string, AnalyticsEvent[]>();
  for (const e of current) { const k = dayKey(new Date(e.timestamp)); dailyMap.set(k, [...(dailyMap.get(k) || []), e]); }
  const daily: DetailedAnalyticsStats['daily'] = [];
  for (let d = new Date(start.getFullYear(), start.getMonth(), start.getDate()); d <= now && daily.length < 92; d = new Date(d.getTime() + 864e5)) {
    const list = dailyMap.get(dayKey(d)) || []; const t = totals(list);
    daily.push({ date: dayKey(d), sessions: t.sessions, visitors: t.visitors, pageViews: t.pageViews, events: t.events });
  }
  const hourly = Array.from({ length: 24 }, (_, hour) => {
    const list = current.filter((e) => new Date(e.timestamp).getHours() === hour);
    return { hour, sessions: new Set(list.map((e) => e.sessionId)).size, pageViews: list.filter((e) => e.eventType === 'page_view').length };
  });
  const weekdayNames = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'];
  const weekdays = weekdayNames.map((label, i) => {
    const list = current.filter((e) => (new Date(e.timestamp).getDay() + 6) % 7 === i);
    return { label, sessions: new Set(list.map((e) => e.sessionId)).size, pageViews: list.filter((e) => e.eventType === 'page_view').length };
  });

  const sessionLists = new Map<string, AnalyticsEvent[]>();
  for (const e of current) sessionLists.set(e.sessionId, [...(sessionLists.get(e.sessionId) || []), e]);
  const pageMap = new Map<string, any>();
  for (const e of current.filter((x) => x.eventType === 'page_view')) {
    const p = pageMap.get(e.route) || { route: e.route, views: 0, sessions: new Set(), entries: 0, exits: 0 };
    p.views++; p.sessions.add(e.sessionId); pageMap.set(e.route, p);
  }
  for (const list of sessionLists.values()) {
    const views = list.filter((e) => e.eventType === 'page_view');
    if (views.length) {
      const first = pageMap.get(views[0].route); if (first) first.entries++;
      const last = pageMap.get(views[views.length - 1].route); if (last) last.exits++;
    }
  }
  const pages = [...pageMap.values()].map((p) => ({ route: p.route, views: p.views, sessions: p.sessions.size, share: pct(p.views, cur.pageViews), entries: p.entries, exits: p.exits }))
    .sort((a, b) => b.views - a.views).slice(0, 25);

  const serviceMap = new Map<string, any>();
  const prevServiceEvents = new Map<string, number>();
  for (const e of previous) { const id = serviceForEvent(e).id; prevServiceEvents.set(id, (prevServiceEvents.get(id) || 0) + 1); }
  for (const e of current) {
    const svc = serviceForEvent(e);
    const s = serviceMap.get(svc.id) || { id: svc.id, label: svc.label, events: 0, pageViews: 0, sessions: new Set(), visitors: new Set(), opens: 0, uses: 0, completions: 0, searches: 0, downloads: 0, forms: 0 };
    s.events++; s.sessions.add(e.sessionId); s.visitors.add(visitorId(e));
    if (e.eventType === 'page_view') s.pageViews++;
    if (e.eventType === 'feature_open') s.opens++;
    if (e.eventType === 'feature_use') s.uses++;
    if (['feature_complete', 'form_complete'].includes(e.eventType)) s.completions++;
    if (e.eventType === 'search') s.searches++;
    if (e.eventType === 'document_download') s.downloads++;
    if (e.eventType.startsWith('form_')) s.forms++;
    serviceMap.set(svc.id, s);
  }
  const services = [...serviceMap.values()].map((s) => ({
    id: s.id, label: s.label, events: s.events, pageViews: s.pageViews, sessions: s.sessions.size, visitors: s.visitors.size,
    sessionShare: pct(s.sessions.size, cur.sessions), opens: s.opens, uses: s.uses, completions: s.completions,
    completionRate: pct(s.completions, s.opens + s.uses), searches: s.searches, downloads: s.downloads, forms: s.forms,
    trend: change(s.events, prevServiceEvents.get(s.id) || 0),
  })).sort((a, b) => b.sessions - a.sessions || b.events - a.events);

  const eventLabels: Record<string, string> = { page_view: 'Zobrazení stránky', feature_open: 'Otevření nástroje', feature_use: 'Použití nástroje', feature_complete: 'Dokončení nástroje', search: 'Vyhledávání', form_start: 'Začátek formuláře', form_complete: 'Odeslání formuláře', document_download: 'Stažení dokumentu', login: 'Přihlášení', logout: 'Odhlášení', session_start: 'Začátek návštěvy', session_end: 'Konec návštěvy' };
  const eventMap = new Map<string, number>();
  for (const e of current) eventMap.set(e.eventType, (eventMap.get(e.eventType) || 0) + 1);

  const registeredSessions = new Set(current.filter((e) => e.userId).map((e) => e.sessionId)).size;
  return {
    timeRange: range, generatedAt: now.toISOString(), periodStart: start.toISOString(), periodEnd: now.toISOString(),
    totals: { ...cur, newVisitors: curVisitors.size - returning, returningVisitors: returning, registeredSessions, anonymousSessions: Math.max(0, cur.sessions - registeredSessions) },
    comparison: { sessions: change(cur.sessions, prev.sessions), visitors: change(cur.visitors, prev.visitors), pageViews: change(cur.pageViews, prev.pageViews), events: change(cur.events, prev.events) },
    daily, hourly, weekdays, pages, services,
    devices: breakdown(current, 'device'), browsers: breakdown(current, 'browser'), operatingSystems: breakdown(current, 'os'),
    languages: breakdown(current, 'language'), sources: breakdown(current, 'source'), campaigns: breakdown(current, 'utmCampaign', true),
    eventTypes: [...eventMap].map(([id, count]) => ({ id, label: eventLabels[id] || FEATURE_LABELS[id] || id, count, share: pct(count, cur.events) })).sort((a, b) => b.count - a.count),
    peakDay: daily.reduce((best, d) => (!best || d.sessions > best.sessions ? d : best), null as DetailedAnalyticsStats['peakDay']),
    peakHour: hourly.reduce((best, h) => (!best || h.sessions > best.sessions ? h : best), null as DetailedAnalyticsStats['peakHour']),
    dataQuality: {
      events: current.length, firstEventAt: current[0]?.timestamp || null, lastEventAt: current[current.length - 1]?.timestamp || null,
      deviceCoverage: pct(current.filter((e) => e.metadata?.device).length, current.length),
      sourceCoverage: pct(current.filter((e) => e.metadata?.source).length, current.length),
      trackedServices: services.length,
    },
  };
}
