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

import { CarePlanService } from './carePlanService';

export async function createPlanImpl(caseId: string, data: Partial<CarePlan>, user: User): Promise<CarePlan> {
  CarePlanService.checkDatabaseAvailable();
  CarePlanService.validatePlanInput(data);

  // Validate child case ownership
  const requestedChildIds = (data.children || []).map(c => c.childId).filter(Boolean);
  if (requestedChildIds.length > 0) {
    await CarePlanService.validateChildCaseOwnership(caseId, requestedChildIds);
  }

  const title = data.title || 'Nový návrh péče';
  const status: CarePlanStatus = (data.status as CarePlanStatus) || 'DRAFT';
  const source: CarePlanSource = (data.source as CarePlanSource) || 'MANUAL';
  const rawType = data.type;
  const type: CarePlanType = (rawType === 'CURRENT' || rawType === 'PROPOSED' || rawType === 'SIMULATION') ? rawType : 'PROPOSED';
  const pattern = data.rotationPattern || '7/7';
  const startDateStr = data.startDate || new Date().toISOString().split('T')[0];

  // Distance calculation if addresses provided
  let distKm = 0;
  let durMin = 0;
  let parentALat = data.parentALat;
  let parentALng = data.parentALng;
  let parentBLat = data.parentBLat;
  let parentBLng = data.parentBLng;

  if (data.parentAAddress && (!parentALat || !parentALng)) {
    const geoA = await GeoRoutingService.geocodeAddress(data.parentAAddress);
    if (geoA) {
      parentALat = geoA.latitude;
      parentALng = geoA.longitude;
    }
  }

  if (data.parentBAddress && (!parentBLat || !parentBLng)) {
    const geoB = await GeoRoutingService.geocodeAddress(data.parentBAddress);
    if (geoB) {
      parentBLat = geoB.latitude;
      parentBLng = geoB.longitude;
    }
  }

  if (parentALat && parentALng && parentBLat && parentBLng) {
    const route = await GeoRoutingService.calculateRoute(
      { lat: parentALat, lng: parentALng },
      { lat: parentBLat, lng: parentBLng }
    );
    distKm = route.distanceKm;
    durMin = route.durationMinutes;
  }

  // Generate days
  const generatedDays =
    data.days && data.days.length > 0
      ? data.days
      : CarePlanService.generateDaysSequence({
          startDate: startDateStr,
          daysCount: 28,
          rotationPattern: pattern,
          defaultHandoverTime: data.defaultHandoverTime || '16:00',
          handoverDistanceKm: distKm,
          handoverDurationMin: durMin,
          holidayRules: data.holidayRules,
        });

  const metrics = CareMetricsEngine.calculateMetrics(generatedDays);

  const created = await prisma!.$transaction(async tx => {
    // If plan is created as ACTIVE, deactivate any other active plan for this case
    if (status === 'ACTIVE') {
      await tx.carePlan.updateMany({
        where: { caseId, status: 'ACTIVE' },
        data: { status: 'DRAFT' },
      });
    }

    const planType: CarePlanType = status === 'ACTIVE' ? 'CURRENT' : (type as CarePlanType);

    return await tx.carePlan.create({
      data: {
        caseId,
        title,
        description: data.description,
        status: status as CarePlanStatus,
        type: planType,
        source: source as CarePlanSource,
        startDate: new Date(startDateStr),
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        rotationPattern: pattern,
        rotationIntervalDays: pattern === '7/7' ? 7 : pattern === '2-2-3' || pattern === '3-4-4-3' ? 14 : 7,
        createdBy: user.name || user.email,
        parentAName: data.parentAName || 'Otec',
        parentBName: data.parentBName || 'Matka',
        parentAAddress: data.parentAAddress,
        parentBAddress: data.parentBAddress,
        parentALat,
        parentALng,
        parentBLat,
        parentBLng,
        parentAPreferences: data.parentAPreferences,
        parentBPreferences: data.parentBPreferences,
        defaultHandoverTime: data.defaultHandoverTime || '16:00',
        metricsJson: JSON.stringify(metrics),
        notes: data.notes,
        children:
          requestedChildIds.length > 0
            ? {
                create: requestedChildIds.map(childId => ({
                  childId,
                })),
              }
            : undefined,
        locations:
          data.locations && data.locations.length > 0
            ? {
                create: data.locations.map(l => ({
                  name: l.name,
                  address: l.address,
                  latitude: l.latitude,
                  longitude: l.longitude,
                  type: (l.type as any) || 'NEUTRAL',
                  notes: l.notes,
                })),
              }
            : undefined,
        holidayRules:
          data.holidayRules && data.holidayRules.length > 0
            ? {
                create: data.holidayRules.map(h => ({
                  holidayType: h.holidayType,
                  name: h.name,
                  startDate: h.startDate ? new Date(h.startDate) : undefined,
                  endDate: h.endDate ? new Date(h.endDate) : undefined,
                  allocationModel: h.allocationModel || 'ALTERNATING_YEARS',
                  evenYearParent: h.evenYearParent || 'PARENT_A',
                  oddYearParent: h.oddYearParent || 'PARENT_B',
                  notes: h.notes,
                })),
              }
            : undefined,
        days: {
          create: generatedDays.map(d => ({
            date: new Date(d.date),
            dayOfWeek: d.dayOfWeek,
            assignedParent: d.assignedParent,
            isOvernight: d.isOvernight,
            overnightParent: d.overnightParent || d.assignedParent,
            schoolParent: d.schoolParent,
            isHandover: d.isHandover,
            handoverTime: d.handoverTime,
            travelDistanceKm: d.travelDistanceKm || 0,
            travelDurationMin: d.travelDurationMin || 0,
            isHoliday: d.isHoliday || false,
            holidayName: d.holidayName,
            notes: d.notes,
          })),
        },
      },
    });
  });

  await AuditService.recordLog(
    'CARE_PLAN_CREATED',
    'CARE_HUB',
    `Vytvořen plán péče '${created.title}' (typ: ${created.type}, režim: ${created.rotationPattern}) pro spis ${caseId}`,
    user
  );

  const fullPlan = await CarePlanService.getPlanById(created.id, caseId);
  if (!fullPlan) throw new Error('Nepodařilo se načíst nově vytvořený plán.');
  return fullPlan;
}

/**
 * Update plan details or override specific days in an atomic transaction
 */

export async function updatePlanImpl(
  planId: string,
  caseId: string,
  data: Partial<CarePlan>,
  user: User
): Promise<CarePlan> {
  CarePlanService.checkDatabaseAvailable();
  CarePlanService.validatePlanInput(data);

  const existing = await prisma!.carePlan.findUnique({
    where: { id: planId },
  });
  if (!existing || existing.caseId !== caseId) {
    throw new Error('Plán péče nebyl nalezen.');
  }

  // Validate child ownership if children array is supplied
  if (data.children) {
    const requestedChildIds = data.children.map(c => c.childId).filter(Boolean);
    await CarePlanService.validateChildCaseOwnership(caseId, requestedChildIds);
  }

  // Atomic transaction for all plan and day updates
  await prisma!.$transaction(async tx => {
    // Re-calculate metrics if days were provided
    let metricsJson = data.metricsJson;
    if (data.days && data.days.length > 0) {
      const metrics = CareMetricsEngine.calculateMetrics(data.days);
      metricsJson = JSON.stringify(metrics);

      // Replace days in transaction
      await tx.careDay.deleteMany({ where: { carePlanId: planId } });
      await tx.careDay.createMany({
        data: data.days.map(d => ({
          carePlanId: planId,
          date: new Date(d.date),
          dayOfWeek: d.dayOfWeek,
          assignedParent: d.assignedParent,
          isOvernight: d.isOvernight,
          overnightParent: d.overnightParent || d.assignedParent,
          schoolParent: d.schoolParent,
          isHandover: d.isHandover,
          handoverTime: d.handoverTime,
          travelDistanceKm: d.travelDistanceKm || 0,
          travelDurationMin: d.travelDurationMin || 0,
          isHoliday: d.isHoliday || false,
          holidayName: d.holidayName,
          notes: d.notes,
        })),
      });
    }

    // Update children relations if provided
    if (data.children) {
      await tx.carePlanChild.deleteMany({ where: { carePlanId: planId } });
      if (data.children.length > 0) {
        await tx.carePlanChild.createMany({
          data: data.children.map(c => ({
            carePlanId: planId,
            childId: c.childId,
          })),
        });
      }
    }

    // Update locations if provided
    if (data.locations) {
      await tx.careLocation.deleteMany({ where: { carePlanId: planId } });
      if (data.locations.length > 0) {
        await tx.careLocation.createMany({
          data: data.locations.map(l => ({
            carePlanId: planId,
            name: l.name,
            address: l.address,
            latitude: l.latitude,
            longitude: l.longitude,
            type: (l.type as any) || 'NEUTRAL',
            notes: l.notes,
          })),
        });
      }
    }

    const sanitizedStatus = data.status && ['DRAFT', 'ACTIVE', 'ARCHIVED', 'PROPOSED'].includes(data.status) ? (data.status as CarePlanStatus) : undefined;
    const sanitizedType = data.type && ['CURRENT', 'PROPOSED', 'SIMULATION'].includes(data.type) ? (data.type as CarePlanType) : undefined;

    // Update plan entity
    await tx.carePlan.update({
      where: { id: planId },
      data: {
        title: data.title,
        description: data.description,
        status: sanitizedStatus,
        type: sanitizedType,
        rotationPattern: data.rotationPattern,
        parentAName: data.parentAName,
        parentBName: data.parentBName,
        parentAAddress: data.parentAAddress,
        parentBAddress: data.parentBAddress,
        parentALat: data.parentALat,
        parentALng: data.parentALng,
        parentBLat: data.parentBLat,
        parentBLng: data.parentBLng,
        parentAPreferences: data.parentAPreferences,
        parentBPreferences: data.parentBPreferences,
        defaultHandoverTime: data.defaultHandoverTime,
        metricsJson,
        notes: data.notes,
        isSharedWithCoParent: data.isSharedWithCoParent,
        version: { increment: 1 },
      },
    });
  });

  await AuditService.recordLog(
    'CARE_PLAN_UPDATED',
    'CARE_HUB',
    `Upraven plán péče ${planId} pro spis ${caseId}`,
    user
  );

  const updated = await CarePlanService.getPlanById(planId, caseId);
  if (!updated) throw new Error('Nepodařilo se načíst upravený plán.');
  return updated;
}

/**
 * Delete plan safely
 */
