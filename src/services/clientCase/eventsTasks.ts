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

export class EventsTasksCase extends CaseCore {
  // ----------------------------------------------------
  public static async createEvent(caseId: string, requestingUser: User, data: Partial<CaseEvent>): Promise<CaseEvent> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    const now = new Date().toISOString();
    const id = `event-${Date.now()}`;

    const evtObj: CaseEvent = {
      id,
      caseId,
      createdBy: requestingUser.id,
      title: data.title || '',
      description: data.description || '',
      category: data.category || 'OTHER',
      eventDate: data.eventDate || now,
      endDate: data.endDate,
      location: data.location || '',
      attachments: data.attachments || null,
      createdAt: now,
      updatedAt: now,
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).caseEvent.create({
      data: {
        id,
        caseId,
        createdBy: requestingUser.id,
        title: evtObj.title,
        description: evtObj.description,
        category: evtObj.category,
        eventDate: new Date(evtObj.eventDate),
        endDate: evtObj.endDate ? new Date(evtObj.endDate) : null,
        location: evtObj.location,
        attachments: evtObj.attachments,
      },
    });
    await AuditService.recordLog(
      'EVENT_CREATED',
      'ClientCase',
      `Vytvořena událost "${evtObj.title}" (${evtObj.category})`,
      requestingUser
    );
    return created;
  }

  public static async updateEvent(eventId: string, requestingUser: User, data: Partial<CaseEvent>): Promise<CaseEvent> {
    const prisma = getPrismaClient();

    const evt = await prisma.caseEvent.findUnique({
      where: {
        id: eventId
      }
    });
    if (!evt) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(evt.caseId, requestingUser);


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const updated = await (prisma).caseEvent.update({
      where: { id: eventId },
      data: {
        title: data.title,
        description: data.description,
        category: data.category,
        eventDate: data.eventDate ? new Date(data.eventDate) : undefined,
        // Nový termín = nová připomínka push notifikací.
        pushRemindedAt: data.eventDate ? null : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        location: data.location,
        attachments: data.attachments,
        updatedAt: new Date(),
      },
    });
    return updated;
  }

  public static async deleteEvent(eventId: string, requestingUser: User): Promise<boolean> {
    const prisma = getPrismaClient();

    const evt = await prisma.caseEvent.findUnique({
      where: {
        id: eventId
      }
    });
    if (!evt) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(evt.caseId, requestingUser);

    if (!prisma)
      throw new Error("Databáze není dostupná.");

    await (prisma).caseEvent.delete({ where: { id: eventId } });
    return true;
  }

  // ----------------------------------------------------
  // DEADLINES CRUD
  // ----------------------------------------------------
  public static async createDeadline(caseId: string, requestingUser: User, data: Partial<CaseDeadline>): Promise<CaseDeadline> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    const now = new Date().toISOString();
    const id = `dead-${Date.now()}`;

    const deadObj: CaseDeadline = {
      id,
      caseId,
      createdBy: requestingUser.id,
      title: data.title || '',
      description: data.description || '',
      dueDate: data.dueDate || now,
      type: data.type || 'COURT',
      isCompleted: !!data.isCompleted,
      priority: data.priority || 'HIGH',
      createdAt: now,
      updatedAt: now,
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).caseDeadline.create({
      data: {
        id,
        caseId,
        createdBy: requestingUser.id,
        title: deadObj.title,
        description: deadObj.description,
        dueDate: new Date(deadObj.dueDate),
        type: deadObj.type,
        isCompleted: deadObj.isCompleted,
        priority: deadObj.priority,
      },
    });
    return created;
  }

  public static async toggleDeadline(deadlineId: string, requestingUser: User): Promise<CaseDeadline> {
    const prisma = getPrismaClient();

    const dead = await prisma.caseDeadline.findUnique({
      where: {
        id: deadlineId
      }
    });
    if (!dead) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(dead.caseId, requestingUser);


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const current = await (prisma).caseDeadline.findUnique({ where: { id: deadlineId } });
    if (current) {
      const updated = await (prisma).caseDeadline.update({
        where: { id: deadlineId },
        data: { isCompleted: !current.isCompleted, updatedAt: new Date() },
      });
      return updated;
    }
  }

  public static async deleteDeadline(deadlineId: string, requestingUser: User): Promise<boolean> {
    const prisma = getPrismaClient();

    const dead = await prisma.caseDeadline.findUnique({
      where: {
        id: deadlineId
      }
    });
    if (!dead) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(dead.caseId, requestingUser);

    if (!prisma)
      throw new Error("Databáze není dostupná.");

    await (prisma).caseDeadline.delete({ where: { id: deadlineId } });
    return true;
  }

  // ----------------------------------------------------
  // TASKS CRUD
  // ----------------------------------------------------
  public static async createTask(caseId: string, requestingUser: User, data: Partial<CaseTask>): Promise<CaseTask> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    const now = new Date().toISOString();
    const id = `task-${Date.now()}`;

    const taskObj: CaseTask = {
      id,
      caseId,
      createdBy: requestingUser.id,
      title: data.title || '',
      description: data.description || '',
      dueDate: data.dueDate,
      priority: data.priority || 'MEDIUM',
      status: data.status || 'TODO',
      createdAt: now,
      updatedAt: now,
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).caseTask.create({
      data: {
        id,
        caseId,
        createdBy: requestingUser.id,
        title: taskObj.title,
        description: taskObj.description,
        dueDate: taskObj.dueDate ? new Date(taskObj.dueDate) : null,
        priority: taskObj.priority,
        status: taskObj.status,
      },
    });
    return created;
  }

  public static async updateTask(taskId: string, requestingUser: User, data: Partial<CaseTask>): Promise<CaseTask> {
    const prisma = getPrismaClient();

    const task = await prisma.caseTask.findUnique({
      where: {
        id: taskId
      }
    });
    if (!task) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(task.caseId, requestingUser);


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const updated = await (prisma).caseTask.update({
      where: { id: taskId },
      data: {
        title: data.title,
        description: data.description,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        priority: data.priority,
        status: data.status,
        updatedAt: new Date(),
      },
    });
    return updated;
  }

  public static async deleteTask(taskId: string, requestingUser: User): Promise<boolean> {
    const prisma = getPrismaClient();

    const task = await prisma.caseTask.findUnique({
      where: {
        id: taskId
      }
    });
    if (!task) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(task.caseId, requestingUser);

    if (!prisma)
      throw new Error("Databáze není dostupná.");

    await (prisma).caseTask.delete({ where: { id: taskId } });
    return true;
  }

  // ----------------------------------------------------
  // NOTES CRUD
}
