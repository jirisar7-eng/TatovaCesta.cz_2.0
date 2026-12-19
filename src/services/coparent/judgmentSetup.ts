// Import nového rozsudku/dohody do CoParent prostoru — jediná logika
// pro přímý import v CoParentu i synchronizaci z Mého případu, aby se
// přepis aktuálních údajů a zachování historie chovaly všude stejně.

import { buildAgreementContent, custodyLabel, scheduleLabel } from './agreementText';
import { cleanChildName, displayChildName, projectChildName } from './childName';
import { generateCareEvents, generateScheduledHandovers, GENERATED_HANDOVER_NOTE_PREFIX } from '../care/careEventsFromJudgment';

/**
 * Import nového rozsudku/dohody do prostoru.
 *
 * Aktuální údaje se přepíšou novými (dítě, režim péče, rozvrh,
 * výživné, budoucí události péče), ale nic z historie se nemaže:
 * předchozí dohoda z importu a předchozí výživné přejdou do stavu
 * SUPERSEDED a zůstávají vidět v dohodách/výdajích jako historie
 * včetně toho, od kdy platily (text dohody nese „Platí od“).
 * Stejné dítě se aktualizuje, nezakládá se duplicitní záznam —
 * pozná se i podle staršího špatně uloženého jména s větou z výroku.
 */
export async function applyJudgmentSetupToSpace(client: any, spaceId: string, userId: string, data: any) {
  const p = client;
  const now = new Date();

  const clean = cleanChildName(data.childName || 'Dítě Novák');
  const firstName = clean.firstName || 'Dítě';
  const lastName = clean.lastName;
  const childNotes = [
    custodyLabel(data.custodyType) ? `Režim péče: ${custodyLabel(data.custodyType)}` : null,
    scheduleLabel(data.scheduleType) ? `Rozvrh: ${scheduleLabel(data.scheduleType)}` : null,
    data.evenWeek?.summary ? `Sudý týden: ${data.evenWeek.summary}` : null,
    data.oddWeek?.summary ? `Lichý týden: ${data.oddWeek.summary}` : null,
    data.court ? `Soud: ${data.court}` : null,
    data.caseNumber ? `Spisová značka: ${data.caseNumber}` : null,
    `Prázdniny: ${data.holidaysRule || 'není určeno'}`,
  ].filter(Boolean).join('. ');

  const childDelegate = p.coParentChild;
  const existingChildren = await childDelegate.findMany({ where: { spaceId } });
  const existingChild = (existingChildren || []).find((c: any) =>
    displayChildName(c) === clean.fullName
    || (data.childBirthDate && c.birthDate === data.childBirthDate
      && cleanChildName(c.firstName).firstName === firstName));
  const child = existingChild
    ? await childDelegate.update({
        where: { id: existingChild.id },
        data: {
          firstName,
          lastName,
          birthDate: data.childBirthDate || existingChild.birthDate || null,
          notes: childNotes,
        },
      })
    : await childDelegate.create({
        data: {
          spaceId,
          firstName,
          lastName,
          birthDate: data.childBirthDate || null,
          notes: childNotes,
        },
      });

  // Naplánovaná předání jen z rozvrhu (začátky a konce intervalů péče,
  // případně týdenní den a čas z výroku), jen do budoucna. Budoucí
  // generovaná předání ze starého rozvrhu se nahradí novými, ať se
  // nemíchají a neduplikují; ruční záznamy a minulost zůstávají.
  const handoverDelegate = p.coParentHandover;
  for (const notePrefix of [
    GENERATED_HANDOVER_NOTE_PREFIX,
    'Čas předání dle rozsudku',
    'Předání dle rozsudku',
  ]) {
    await handoverDelegate.deleteMany({
      where: {
        spaceId,
        status: 'SCHEDULED',
        confirmedByFather: false,
        confirmedByMother: false,
        scheduledAt: { gte: now },
        notes: { startsWith: notePrefix },
      },
    });
  }
  const generatedHandovers = generateScheduledHandovers(data, now, 60);
  let handover: any = null;
  for (const generated of generatedHandovers) {
    const created = await handoverDelegate.create({
      data: {
        spaceId,
        scheduledAt: generated.scheduledAt,
        location: generated.location,
        status: 'SCHEDULED',
        confirmedByFather: false,
        confirmedByMother: false,
        notes: generated.notes,
      },
    });
    if (!handover) handover = created;
  }

  // Výživné: nové přepíše aktuální, předchozí zůstává v historii.
  // Když nový dokument částku neuvádí, starou nemažeme — extrakce ji
  // mohla minout a uživatel ji v náhledu nepotvrdil jako nulovou.
  const expenseDelegate = p.coParentExpense;
  const supersedeAlimony = async (titlePrefix: string) => {
    await expenseDelegate.updateMany({
      where: {
        spaceId,
        category: 'ALIMONY',
        status: { in: ['APPROVED', 'PENDING'] },
        title: { startsWith: titlePrefix },
      },
      data: { status: 'SUPERSEDED' },
    });
  };
  if (data.alimonyAmount && data.alimonyAmount > 0) {
    await supersedeAlimony('Měsíční výživné');
    await expenseDelegate.create({
      data: {
        spaceId,
        title: `Měsíční výživné na ${firstName} (${data.alimonyDueDate}. den v měsíci)`,
        amount: Number(data.alimonyAmount),
        currency: 'CZK',
        category: 'ALIMONY',
        status: 'APPROVED',
        createdBy: userId,
      },
    });
  }

  if (data.alimonyDebtAmount && data.alimonyDebtAmount > 0) {
    await supersedeAlimony('Dlužné výživné');
    await expenseDelegate.create({
      data: {
        spaceId,
        title: `Dlužné výživné na ${firstName}${data.alimonyDebtPeriod ? ` za ${data.alimonyDebtPeriod}` : ''}${data.alimonyDebtDueDate ? ` (${data.alimonyDebtDueDate})` : ''}`,
        amount: Number(data.alimonyDebtAmount),
        currency: 'CZK',
        category: 'ALIMONY',
        status: 'PENDING',
        createdBy: userId,
      },
    });
  }

  // Dohoda: předchozí z importu do historie, nová je aktuálně platná.
  const agreementDelegate = p.coParentAgreement;
  await agreementDelegate.updateMany({
    where: { spaceId, status: 'ACCEPTED', title: { startsWith: 'Soudní rozsudek' } },
    data: { status: 'SUPERSEDED' },
  });
  const validFrom = data.effectiveDate || data.judgmentDate;
  await agreementDelegate.create({
    data: {
      spaceId,
      title: `Soudní rozsudek / Dohoda o péči - ${clean.fullName}${validFrom ? ` (platí od ${validFrom})` : ''}`,
      content: buildAgreementContent(data),
      status: 'ACCEPTED',
    },
  });

  // Budoucí události péče ze starého rozvrhu nahradit novými, ať se
  // rozvrhy nemíchají a neduplikují. Minulé události zůstávají.
  const eventDelegate = p.coParentEvent;
  await eventDelegate.deleteMany({
    where: {
      spaceId,
      category: 'CARE',
      title: { startsWith: 'Péče (' },
      startDate: { gte: now },
    },
  });
  for (const event of generateCareEvents(data, now, 60)) {
    await eventDelegate.create({
      data: {
        spaceId,
        title: event.title,
        description: event.description,
        startDate: event.startDate,
        endDate: event.endDate,
        category: event.category,
      },
    });
  }

  return { success: true, child: projectChildName(child), handover, handoversCount: generatedHandovers.length, childFullName: clean.fullName };
}
