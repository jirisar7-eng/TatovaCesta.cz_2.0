import { prisma, isPrismaAvailable } from '../../db/prisma';
import { AuditService } from '../auditService';
import {
  CarePlan,
  CarePlanStatus,
  CarePlanType,
  CarePlanSource,
  CareDay,
  CareLocation,
  CareHolidayRule,
  CareSimulationVariant,
  CareSimulationComparison,
  User,
  CareMetrics,
} from '../../types';
import { CareMetricsEngine } from './careMetricsEngine';
import { GeoRoutingService } from './geoRoutingService';

export interface GenerateDaysOptions {
  startDate: string; // YYYY-MM-DD
  daysCount?: number; // default 28 or 90
  rotationPattern: '7/7' | '2-2-3' | '3-4-4-3' | 'ALTERNATING_WEEKENDS' | 'EXTENDED_WEEKENDS' | 'CUSTOM' | string;
  startParent?: 'PARENT_A' | 'PARENT_B';
  defaultHandoverTime?: string;
  handoverDistanceKm?: number;
  handoverDurationMin?: number;
  holidayRules?: CareHolidayRule[];
}

import { createPlanImpl, updatePlanImpl } from './carePlanWrite';

import { CarePlanService } from './carePlanService';

export async function syncPlanToCaseCalendarImpl(
  planId: string,
  caseId: string,
  user: User
): Promise<{ syncedEventsCount: number }> {
  CarePlanService.checkDatabaseAvailable();

  const plan = await CarePlanService.getPlanById(planId, caseId);
  if (!plan) {
    throw new Error('Plán péče nebyl nalezen.');
  }
  if (!plan.days || plan.days.length === 0) {
    throw new Error('Plán nemá žádné definované dny k synchronizaci.');
  }

  const handoverDays = plan.days.filter(d => d.isHandover);

  // ATOMIC TRANSACTION
  const result = await prisma!.$transaction(async tx => {
    // 1. Deactivate other active plans for this case
    await tx.carePlan.updateMany({
      where: { caseId, status: 'ACTIVE' },
      data: { status: 'DRAFT' },
    });

    // 2. Mark this plan as ACTIVE and CURRENT
    await tx.carePlan.update({
      where: { id: planId },
      data: { status: 'ACTIVE', type: 'CURRENT' },
    });

    // 3. Update case currentCareType
    await tx.case.update({
      where: { id: caseId },
      data: { currentCareType: plan.rotationPattern || 'STRIDAVA' },
    });

    // 4. Delete previously generated care plan events for this case (NEVER touch MANUAL events!)
    await tx.caseEvent.deleteMany({
      where: {
        caseId,
        sourceType: 'CARE_PLAN',
      },
    });

    // 5. Create new CaseEvent entries for every handover day
    let count = 0;
    for (const hd of handoverDays) {
      const eventDate = new Date(`${hd.date}T${hd.handoverTime || '16:00'}:00`);
      const parentName = hd.assignedParent === 'PARENT_A' ? plan.parentAName || 'Otec' : plan.parentBName || 'Matka';

      await tx.caseEvent.create({
        data: {
          caseId,
          createdBy: user.name || user.email || 'Systém',
          title: `Předání dítěte: ${parentName}`,
          description: `Pravidelné předání dle plánu péče '${plan.title}'. Převzetí do péče: ${parentName}.${
            hd.travelDistanceKm ? ` Vzdálenost: ${hd.travelDistanceKm} km.` : ''
          }`,
          category: 'CHILD_HANDOVER',
          sourceType: 'CARE_PLAN',
          carePlanId: planId,
          careDayId: hd.id,
          eventDate,
          location: hd.handoverLocation?.name || hd.handoverLocation?.address || 'Místo předání dle dohody',
        },
      });
      count++;
    }

    return count;
  });

  // 6. Record audit log
  await AuditService.recordLog(
    'CARE_PLAN_CALENDAR_SYNC',
    'CARE_HUB',
    `Synchronizován plán péče '${plan.title}' (${planId}) do kalendáře spisu ${caseId}. Vytvořeno ${result} událostí předání.`,
    user
  );

  return { syncedEventsCount: result };
}
