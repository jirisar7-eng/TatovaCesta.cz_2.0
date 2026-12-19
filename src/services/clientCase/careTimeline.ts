import { moneyDecimal } from '../money';
import { isDownloadable } from '../scanGate';
import { prisma, isPrismaAvailable, markPrismaUnavailable, isFallbackAllowed } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { AuditService } from '../auditService';
import { CarePlanService } from '../care/carePlanService';
import { CareOccurrenceEngine } from '../care/careOccurrenceEngine';
import { DeterministicJudgmentParser } from '../deterministicJudgmentParser';
import {
  User, ClientCase, CaseParticipant, CaseChild, CaseEvent, CaseDeadline,
  CaseTask, CaseNote, CaseDocument, CaseEvidence, CaseCommunication,
  CareArrangement, CaseTimelineItem,
} from '../../types';

export const getPrismaClient = () => prisma;

import { CaseCore } from './core';

export class CareTimelineCase extends CaseCore {
  // ----------------------------------------------------
  public static async createCareArrangement(caseId: string, requestingUser: User, data: Partial<CareArrangement>): Promise<CareArrangement> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    const now = new Date().toISOString();
    const id = `care-${Date.now()}`;

    const careObj: CareArrangement = {
      id,
      caseId,
      title: data.title || 'Střídavá péče',
      type: data.type || 'STRIDAVA',
      intervalDays: data.intervalDays || 7,
      handoverDay: data.handoverDay || 'Pátek 16:00',
      handoverLocation: data.handoverLocation || '',
      childSupportAmount: data.childSupportAmount || 0,
      notes: data.notes || '',
      validFrom: data.validFrom,
      validTo: data.validTo,
      createdAt: now,
      updatedAt: now,
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).careArrangement.create({
      data: {
        id,
        caseId,
        title: careObj.title,
        type: careObj.type,
        intervalDays: careObj.intervalDays,
        handoverDay: careObj.handoverDay,
        handoverLocation: careObj.handoverLocation,
        childSupportAmount: careObj.childSupportAmount,
        childSupportAmountDecimal: moneyDecimal(careObj.childSupportAmount),
        currency: 'CZK',
        notes: careObj.notes,
        validFrom: careObj.validFrom ? new Date(careObj.validFrom) : null,
        validTo: careObj.validTo ? new Date(careObj.validTo) : null,
      },
    });
    return created;
  }

  // ----------------------------------------------------
  // COMMUNICATIONS CRUD
  // ----------------------------------------------------
  public static async createCommunication(caseId: string, requestingUser: User, data: Partial<CaseCommunication>): Promise<CaseCommunication> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    const now = new Date().toISOString();
    const id = `comm-${Date.now()}`;

    const commObj: CaseCommunication = {
      id,
      caseId,
      createdBy: requestingUser.id,
      participantName: data.participantName || 'Účastník',
      channel: data.channel || 'EMAIL',
      date: data.date || now,
      summary: data.summary || '',
      tone: data.tone || 'NEUTRAL',
      attachments: data.attachments || null,
      createdAt: now,
      updatedAt: now,
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).caseCommunication.create({
      data: {
        id,
        caseId,
        createdBy: requestingUser.id,
        participantName: commObj.participantName,
        channel: commObj.channel,
        date: new Date(commObj.date),
        summary: commObj.summary,
        tone: commObj.tone,
        attachments: commObj.attachments,
      },
    });
    return created;
  }

  // ----------------------------------------------------
  // TIMELINE & CHRONOLOGY AGGREGATION
  // ----------------------------------------------------
  public static async getTimeline(caseId: string, requestingUser: User): Promise<CaseTimelineItem[]> {
    const prisma = getPrismaClient();

    const activeCase = await this.getCaseById(caseId, requestingUser);
    if (!activeCase) return [];

    const timeline: CaseTimelineItem[] = [];

    // 1. Events
    (activeCase.events || []).forEach((e) => {
      timeline.push({
        id: `timeline-event-${e.id}`,
        type: 'EVENT',
        date: e.eventDate,
        title: e.title,
        description: e.description,
        category: e.category,
        badge: `Událost (${e.category})`,
        meta: { location: e.location },
      });
    });

    // 2. Deadlines
    (activeCase.deadlines || []).forEach((d) => {
      timeline.push({
        id: `timeline-dead-${d.id}`,
        type: 'DEADLINE',
        date: d.dueDate,
        title: d.title,
        description: d.description,
        category: d.type,
        badge: d.isCompleted ? 'Termín splněn' : 'Lhůta / Termín',
        status: d.isCompleted ? 'COMPLETED' : 'PENDING',
        priority: d.priority,
      });
    });

    // 3. Documents
    (activeCase.documents || []).forEach((doc) => {
      timeline.push({
        id: `timeline-doc-${doc.id}`,
        type: 'DOCUMENT',
        date: doc.createdAt,
        title: `Vložení dokumentu: ${doc.name}`,
        description: doc.notes || `Kategorie: ${doc.category}, formát: ${doc.fileType.toUpperCase()}`,
        category: doc.category,
        badge: 'Dokument',
        meta: { fileUrl: isDownloadable((doc as any).scanStatus) ? doc.fileUrl : '', size: doc.size, scanStatus: (doc as any).scanStatus || 'NOT_SCANNED' },
      });
    });

    // 4. Tasks
    (activeCase.tasks || []).forEach((t) => {
      if (t.dueDate) {
        timeline.push({
          id: `timeline-task-${t.id}`,
          type: 'TASK',
          date: t.dueDate,
          title: `Úkol: ${t.title}`,
          description: t.description,
          status: t.status,
          priority: t.priority,
          badge: 'Úkol',
        });
      }
    });

    // 5. Communications
    (activeCase.communications || []).forEach((c) => {
      timeline.push({
        id: `timeline-comm-${c.id}`,
        type: 'COMMUNICATION',
        date: c.date,
        title: `Komunikace: ${c.participantName} (${c.channel})`,
        description: c.summary,
        badge: 'Komunikace',
        meta: { tone: c.tone },
      });
    });

    // Sort chronologically descending (newest first)
    return timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  // ----------------------------------------------------
  // JUDGMENT IMPORT & CASE SYNC (PHASE 2 - ATOMIC TRANSACTION)
}
