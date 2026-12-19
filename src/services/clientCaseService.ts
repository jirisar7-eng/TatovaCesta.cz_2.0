import { CaseCore } from './clientCase/core';
import { ChildrenParticipantsCase } from './clientCase/childrenParticipants';
import { EventsTasksCase } from './clientCase/eventsTasks';
import { NotesDocsCase } from './clientCase/notesDocs';
import { CareTimelineCase } from './clientCase/careTimeline';
import { JudgmentCase } from './clientCase/judgment';
import { ExportCase } from './clientCase/export';
import { FictionalCase } from './clientCase/fictional';
import { FamilyCalendarCase } from './clientCase/familyCalendar';

// Veřejné API beze změny: statické metody modulů podle domén složené do jedné třídy.
function composeStatics<T extends object>(target: T, ...sources: object[]): T {
  for (const source of sources) {
    const descriptors = Object.getOwnPropertyDescriptors(source);
    delete (descriptors as any).length;
    delete (descriptors as any).name;
    delete (descriptors as any).prototype;
    Object.defineProperties(target, descriptors);
  }
  return target;
}

export const ClientCaseService = composeStatics(
  CaseCore, ChildrenParticipantsCase, EventsTasksCase, NotesDocsCase,
  CareTimelineCase, JudgmentCase, ExportCase, FictionalCase, FamilyCalendarCase,
) as typeof CaseCore & typeof ChildrenParticipantsCase & typeof EventsTasksCase &
  typeof NotesDocsCase & typeof CareTimelineCase & typeof JudgmentCase & typeof ExportCase & typeof FictionalCase &
  typeof FamilyCalendarCase;
