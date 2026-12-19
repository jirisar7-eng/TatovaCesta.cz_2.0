import { prisma } from '../../db/prisma';
import type { User } from '../../types';

/**
 * Fiktivní ukázkový spis: všechna jména, data i čísla jsou vymyšlená a
 * označená jako fiktivní. Slouží k vyzkoušení všech záložek Mého případu
 * bez skutečných údajů. Dokument se záměrně nevytváří — trezor vyžaduje
 * skutečný nahraný soubor, falešný záznam by lhal.
 */
export const FICTIONAL_CASE_TITLE = 'FIKTIVNÍ SPIS – ukázka funkcí (ne skutečný případ)';

const day = 86400000;

export const fictionalCaseData = (ownerId: string, now = new Date()) => {
  const at = (offsetDays: number) => new Date(now.getTime() + offsetDays * day);
  return {
    ownerId,
    title: FICTIONAL_CASE_TITLE,
    caseNumber: '0 P 0/2026 (fiktivní)',
    court: 'Fiktivní okresní soud',
    caseType: 'OPATROVNICKE',
    status: 'ACTIVE',
    description: 'Ukázkový spis se zcela vymyšlenými údaji pro vyzkoušení funkcí. Kdykoli ho lze smazat tlačítkem Smazat spis.',
    currentCareType: 'STRIDAVA',
    participants: { create: [
      { name: 'Fiktivní otec', role: 'OTEC', email: 'otec@example.invalid', institution: 'Fiktivní účastník' },
      { name: 'Fiktivní matka', role: 'MATKA', email: 'matka@example.invalid', institution: 'Fiktivní účastník' },
      { name: 'Fiktivní pracovnice OSPOD', role: 'OSPOD', institution: 'Fiktivní OSPOD' },
      { name: 'Fiktivní soudkyně', role: 'SOUDCE', institution: 'Fiktivní okresní soud' },
    ] },
    children: { create: [
      { firstName: 'Fiktivní', lastName: 'Dítě Jedna', dateOfBirth: '2018-01-01', schoolName: 'Fiktivní základní škola', notes: 'Vymyšlené dítě pro ukázku.' },
      { firstName: 'Fiktivní', lastName: 'Dítě Dva', dateOfBirth: '2021-01-01', schoolName: 'Fiktivní mateřská škola', notes: 'Vymyšlené dítě pro ukázku.' },
    ] },
    events: { create: [
      { createdBy: ownerId, title: 'Fiktivní podání návrhu', category: 'COURT', eventDate: at(-30), location: 'Fiktivní okresní soud', description: 'Ukázková minulá událost časové osy a deníku.' },
      { createdBy: ownerId, title: 'Fiktivní předání dětí', category: 'CHILD_HANDOVER', eventDate: at(-2), location: 'Fiktivní místo předání', description: 'Ukázkový záznam incidentu/deníku.' },
      { createdBy: ownerId, title: 'Fiktivní jednání u soudu', category: 'COURT', eventDate: at(14), location: 'Fiktivní okresní soud, místnost 0', description: 'Ukázkový budoucí termín kalendáře.' },
      { createdBy: ownerId, title: 'Fiktivní schůzka na OSPOD', category: 'OSPOD', eventDate: at(7), location: 'Fiktivní OSPOD', description: 'Ukázkový budoucí termín kalendáře.' },
    ] },
    deadlines: { create: [
      { createdBy: ownerId, title: 'Fiktivní lhůta pro vyjádření', type: 'COURT', dueDate: at(10), priority: 'HIGH', description: 'Ukázková otevřená lhůta.' },
      { createdBy: ownerId, title: 'Fiktivní splněná lhůta', type: 'OTHER', dueDate: at(-5), priority: 'LOW', isCompleted: true },
    ] },
    tasks: { create: [
      { createdBy: ownerId, title: 'Fiktivní úkol: připravit podklady', status: 'TODO', priority: 'HIGH', dueDate: at(5) },
      { createdBy: ownerId, title: 'Fiktivní úkol: hotovo', status: 'DONE', priority: 'LOW' },
    ] },
    notes: { create: [
      { createdBy: ownerId, title: 'Fiktivní strategický zápis', content: 'Vymyšlená poznámka pro ukázku záložky Strategické zápisy.', category: 'STRATEGY', visibility: 'PRIVATE' },
    ] },
    evidence: { create: [
      { createdBy: ownerId, title: 'Fiktivní důkaz bez souboru', type: 'RECORD', date: at(-2), relevance: 'Ukázka katalogu důkazů; skutečný dokument se nahrává v trezoru.', description: 'Záměrně bez nahraného souboru.' },
    ] },
    communications: { create: [
      { createdBy: ownerId, participantName: 'Fiktivní matka', channel: 'EMAIL', date: at(-3), summary: 'Fiktivní souhrn komunikace pro ukázku.', tone: 'NEUTRAL' },
    ] },
    careArrangements: { create: [
      { title: 'Fiktivní střídavá péče 7/7', type: 'STRIDAVA', intervalDays: 7, handoverDay: 'Pátek 16:00', handoverLocation: 'Fiktivní místo předání', childSupportAmount: 0, validFrom: at(-30), notes: 'Ukázkový režim péče.' },
    ] },
  };
};

export class FictionalCase {
  public static async createFictionalCase(user: User) {
    if (!prisma) throw new Error('Databáze není dostupná.');
    return prisma.case.create({
      data: fictionalCaseData(user.id) as any,
      include: {
        children: true, participants: true, events: true, deadlines: true,
        tasks: true, notes: true, documents: true, evidence: true,
        communications: true, careArrangements: true,
        carePlans: { include: { days: true, holidayRules: true, children: true } },
      },
    });
  }
}
