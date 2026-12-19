import type { ClientCase } from '../../types';
import type { CaseTabKey } from './types';

/**
 * Jediný registr záložek Můj případ: skupina, popisek, jedno téma a
 * navazující funkce portálu. Navigace, přehled i lišta navazujících
 * funkcí čtou odsud, aby se popisky a vazby nerozcházely.
 */

export interface CaseRelatedLink {
  label: string;
  path: string;
  hint: string;
}

export interface CaseTabDef {
  key: CaseTabKey;
  label: string;
  group: string;
  /** Jedno téma záložky, viditelné jako podnadpis. */
  topic: string;
  related: CaseRelatedLink[];
}

const COPARENT: CaseRelatedLink = { label: 'CoParent hub', path: '/coparent-hub', hint: 'Spolurodičovská komunikace a koordinace' };
const DOKUMENTY: CaseRelatedLink = { label: 'Vzory dokumentů', path: '/dokumenty', hint: 'Návrhy a podání ke stažení' };
const KALKULACKA: CaseRelatedLink = { label: 'Kalkulačka výživného', path: '/kalkulacka-vyzivneho', hint: 'Orientační výpočet podle tabulek' };
const PORADNA: CaseRelatedLink = { label: 'Právní poradna', path: '/pravni-poradna', hint: 'Orientace v právech a postupech' };
const JUDIKATURA: CaseRelatedLink = { label: 'Judikatura', path: '/judikatura', hint: 'Nálezy k péči a styku' };
const KRIZE: CaseRelatedLink = { label: 'Krizová pomoc', path: '/krizova-pomoc', hint: 'Okamžitá pomoc a kontakty' };
const KOMUNITA: CaseRelatedLink = { label: 'Komunita', path: '/komunita', hint: 'Zkušenosti ostatních otců' };
const RODINNY_KALENDAR: CaseRelatedLink = { label: 'Rodinný kalendář a rituály', path: '/projekty', hint: 'Propojení termínů spisu s rodinným kalendářem' };

export const CASE_TAB_GROUPS = ['Spis', 'Péče a děti', 'Dokumenty a důkazy', 'Organizace', 'Zabezpečení'] as const;

export const CASE_TABS: CaseTabDef[] = [
  { key: 'overview', label: 'Přehled spisu', group: 'Spis', topic: 'Stav spisu a další kroky na jednom místě', related: [PORADNA, COPARENT, KRIZE] },
  { key: 'proceedings', label: 'Soud & OSPOD', group: 'Spis', topic: 'Údaje řízení, účastníci a režimy péče', related: [PORADNA, JUDIKATURA, DOKUMENTY] },
  { key: 'timeline', label: 'Časová osa', group: 'Spis', topic: 'Chronologie událostí, dokumentů a lhůt', related: [PORADNA, DOKUMENTY] },
  { key: 'care', label: 'Péče & Harmonogram', group: 'Péče a děti', topic: 'Plán péče, simulátor a předávání', related: [COPARENT, KALKULACKA] },
  { key: 'children', label: 'Děti ve spisu', group: 'Péče a děti', topic: 'Profily dětí evidovaných ve spisu', related: [COPARENT, KALKULACKA] },
  { key: 'calendar', label: 'Kalendář péče', group: 'Péče a děti', topic: 'Termíny, jednání a předávání v kalendáři, propojení s Rodinným kalendářem', related: [COPARENT, RODINNY_KALENDAR] },
  { key: 'documents', label: 'Trezor dokumentů', group: 'Dokumenty a důkazy', topic: 'Nahrané dokumenty spisu', related: [DOKUMENTY, PORADNA] },
  { key: 'evidence', label: 'Katalog důkazů', group: 'Dokumenty a důkazy', topic: 'Důkazy zařazené ke spisu', related: [DOKUMENTY, JUDIKATURA] },
  { key: 'events', label: 'Deník & Incidenty', group: 'Organizace', topic: 'Záznamy událostí a incidentů', related: [COPARENT, KOMUNITA] },
  { key: 'tasks', label: 'Úkoly & Lhůty', group: 'Organizace', topic: 'Otevřené úkoly a soudní lhůty', related: [PORADNA, DOKUMENTY] },
  { key: 'notes', label: 'Strategické zápisy', group: 'Organizace', topic: 'Poznámky a strategie postupu', related: [PORADNA, JUDIKATURA] },
  { key: 'security', label: 'Zabezpečení & Export', group: 'Zabezpečení', topic: 'Export spisu a zabezpečení přístupu', related: [PORADNA] },
  { key: 'offline-sync', label: 'Offline Trezor & Sync', group: 'Zabezpečení', topic: 'Lokální trezor a fronta konceptů', related: [KRIZE] },
];

export const caseTabDef = (key: CaseTabKey): CaseTabDef =>
  CASE_TABS.find((t) => t.key === key) ?? CASE_TABS[0];

/** Počet, který má smysl ukazovat v navigaci (otevřené, ne historické). */
export const caseTabCount = (key: CaseTabKey, activeCase: ClientCase | null, queueLength: number): number | undefined => {
  if (!activeCase) return undefined;
  switch (key) {
    case 'children': return activeCase.children?.length;
    case 'calendar': return (activeCase.events || []).filter((e) => new Date(e.eventDate).getTime() >= Date.now() - 86400000).length;
    case 'documents': return activeCase.documents?.length;
    case 'proceedings': return activeCase.participants?.length;
    case 'tasks':
      return (activeCase.tasks || []).filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED').length
        + (activeCase.deadlines || []).filter((d) => !d.isCompleted).length;
    case 'notes': return activeCase.notes?.length;
    case 'evidence': return activeCase.evidence?.length;
    case 'offline-sync': return queueLength;
    default: return undefined;
  }
};

export interface CaseNextStep {
  id: string;
  label: string;
  done: boolean;
  tab: CaseTabKey;
}

/** Checklist úplnosti spisu; každý krok vede na záložku, kde se doplní. */
export const caseNextSteps = (activeCase: ClientCase): CaseNextStep[] => [
  { id: 'children', label: 'Přidat dítě do spisu', done: (activeCase.children || []).length > 0, tab: 'children' },
  { id: 'court', label: 'Vyplnit soud a spisovou značku', done: Boolean(activeCase.court && activeCase.caseNumber), tab: 'proceedings' },
  { id: 'care-type', label: 'Nastavit režim péče', done: Boolean(activeCase.currentCareType), tab: 'care' },
  { id: 'participants', label: 'Evidovat účastníky řízení', done: (activeCase.participants || []).length > 1, tab: 'proceedings' },
  { id: 'documents', label: 'Nahrát první dokument (např. rozsudek)', done: (activeCase.documents || []).length > 0, tab: 'documents' },
  { id: 'deadlines', label: 'Zapsat nejbližší lhůtu nebo termín', done: (activeCase.deadlines || []).length > 0 || (activeCase.events || []).length > 0, tab: 'tasks' },
];

export const caseCompleteness = (activeCase: ClientCase): number => {
  const steps = caseNextSteps(activeCase);
  return Math.round((steps.filter((s) => s.done).length / steps.length) * 100);
};
