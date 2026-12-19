import React from 'react';
import type { ClientCase } from '../../types';
import { caseCompleteness, caseNextSteps } from '../../pages/myCase/caseTabs';
import type { CaseTabKey } from '../../pages/myCase/types';
import {
  Baby, Building, CalendarClock, CheckCircle2, Circle, Clock,
  FileText, FolderOpen, Plus, Scale, CheckSquare,
} from 'lucide-react';

interface CaseOverviewTabProps {
  activeCase: ClientCase;
  onTabChange: (tabKey: CaseTabKey) => void;
  onOpenNewEvent: () => void;
  onOpenNewTask: () => void;
  onOpenNewDoc: () => void;
  onOpenNewDeadline: () => void;
  onOpenJudgmentImport: () => void;
}

/**
 * Přehled = jedno téma: stav spisu a další kroky.
 * Detail dětí, dokumentů, úkolů a účastníků žije na vlastních záložkách,
 * tady jsou jen počty a odkazy na ně.
 */
export const CaseOverviewTab: React.FC<CaseOverviewTabProps> = ({
  activeCase, onTabChange, onOpenNewEvent, onOpenNewTask, onOpenNewDoc, onOpenJudgmentImport,
}) => {
  const children = activeCase.children || [];
  const openDeadlines = (activeCase.deadlines || []).filter((d) => !d.isCompleted);
  const openTasks = (activeCase.tasks || []).filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED');
  const steps = caseNextSteps(activeCase);
  const completeness = caseCompleteness(activeCase);
  const nextDeadline = [...openDeadlines]
    .filter((d) => new Date(d.dueDate).getTime() >= Date.now())
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];
  const nextEvent = [...(activeCase.events || [])]
    .filter((e) => new Date(e.eventDate).getTime() >= Date.now())
    .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime())[0];

  const careText = (type?: string) => ({
    STRIDAVA: 'Střídavá péče', SPOLECNA: 'Společná péče rodičů',
    VYHRADNI_OTEC: 'Výhradní péče otce', VYHRADNI_MATKA: 'Péče matky s úpravou styku',
    UPRAVA_STYKU: 'Rozšířený styk otce',
  } as Record<string, string>)[type || ''] || 'Zatím nevyplněno';

  const metrics: Array<{ label: string; value: number; unit: string; tab: CaseTabKey; icon: React.ReactNode }> = [
    { label: 'Děti ve spisu', value: children.length, unit: children.length === 1 ? 'dítě' : 'dětí', tab: 'children', icon: <Baby className="w-4 h-4" /> },
    { label: 'Otevřené lhůty', value: openDeadlines.length, unit: 'lhůt', tab: 'tasks', icon: <Clock className="w-4 h-4" /> },
    { label: 'Aktivní úkoly', value: openTasks.length, unit: 'k řešení', tab: 'tasks', icon: <CheckSquare className="w-4 h-4" /> },
    { label: 'Dokumenty', value: (activeCase.documents || []).length, unit: 'v trezoru', tab: 'documents', icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-extrabold">
                {activeCase.status === 'CLOSED' ? 'Uzavřeno' : activeCase.status === 'ARCHIVED' ? 'Archivováno' : 'Aktivní řízení'}
              </span>
              <span className="px-3 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-full text-xs font-bold">
                {activeCase.caseType === 'OPATROVNICKE' ? 'Opatrovnické řízení' : activeCase.caseType}
              </span>
              {activeCase.caseNumber && (
                <span className="px-3 py-1 bg-slate-100 text-slate-700 border border-slate-200 rounded-full text-xs font-mono font-bold">
                  Spis. zn: {activeCase.caseNumber}
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{activeCase.title}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {activeCase.description || 'Osobní klientská složka pro evidenci řízení, péče o děti a související agendy.'}
            </p>
            <div className="flex flex-wrap items-center gap-y-2 gap-x-6 pt-2 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5 text-slate-700 font-semibold">
                <Building className="w-4 h-4 text-blue-600" />
                {activeCase.court || 'Soud zatím nevyplněn'}
              </span>
              <button onClick={() => onTabChange('care')} className="flex items-center gap-1.5 text-slate-700 font-semibold cursor-pointer min-h-11">
                <Scale className="w-4 h-4 text-blue-600" />
                Režim: <strong className="text-blue-900">{careText(activeCase.currentCareType)}</strong>
              </button>
            </div>
            {(nextDeadline || nextEvent) && (
              <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900 pt-1">
                <CalendarClock className="w-4 h-4" />
                {nextDeadline
                  ? `Nejbližší lhůta: ${nextDeadline.title} (${new Date(nextDeadline.dueDate).toLocaleDateString('cs-CZ')})`
                  : `Nejbližší termín: ${nextEvent!.title} (${new Date(nextEvent!.eventDate).toLocaleDateString('cs-CZ')})`}
              </p>
            )}
          </div>
          <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0">
            <button onClick={onOpenJudgmentImport} className="px-4 min-h-11 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs flex items-center gap-2 cursor-pointer">
              <FileText className="w-4 h-4" /> Nahrát rozsudek
            </button>
            <button onClick={onOpenNewEvent} className="px-4 min-h-11 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs flex items-center gap-2 cursor-pointer">
              <Plus className="w-4 h-4" /> Zapsat událost
            </button>
            <button onClick={onOpenNewDoc} className="px-4 min-h-11 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-2 cursor-pointer">
              <FolderOpen className="w-4 h-4 text-blue-600" /> Nahrát dokument
            </button>
            <button onClick={onOpenNewTask} className="px-4 min-h-11 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-2 cursor-pointer">
              <CheckSquare className="w-4 h-4 text-emerald-600" /> Nový úkol
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <button key={m.label} onClick={() => onTabChange(m.tab)}
            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs hover:border-blue-300 transition-all cursor-pointer text-left min-h-11">
            <span className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
              {m.label}<span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">{m.icon}</span>
            </span>
            <span className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-slate-900">{m.value}</span>
              <span className="text-xs text-slate-500 font-medium">{m.unit}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-bold text-slate-900">Další kroky</h3>
          <span className="text-xs font-black text-blue-900">Úplnost spisu {completeness} %</span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-valuenow={completeness} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-blue-900 rounded-full transition-all" style={{ width: `${completeness}%` }} />
        </div>
        <ul className="divide-y divide-slate-100">
          {steps.map((s) => (
            <li key={s.id}>
              <button onClick={() => onTabChange(s.tab)}
                className="w-full flex items-center gap-3 py-2.5 min-h-11 text-left cursor-pointer hover:bg-slate-50 rounded-xl px-2">
                {s.done
                  ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  : <Circle className="w-5 h-5 text-slate-300 shrink-0" />}
                <span className={`text-sm font-semibold ${s.done ? 'text-slate-400 line-through' : 'text-slate-800'}`}>{s.label}</span>
                {!s.done && <span className="ml-auto text-xs font-bold text-blue-700">Doplnit</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
