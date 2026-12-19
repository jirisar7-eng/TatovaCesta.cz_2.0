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

export class ChildrenParticipantsCase extends CaseCore {
  // ----------------------------------------------------
  public static async createChild(caseId: string, requestingUser: User, data: Partial<CaseChild>): Promise<CaseChild> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    const now = new Date().toISOString();
    const id = `child-${Date.now()}`;

    const childObj: CaseChild = {
      id,
      caseId,
      firstName: data.firstName || 'Dítě',
      lastName: data.lastName || '',
      dateOfBirth: data.dateOfBirth || '',
      birthNumber: data.birthNumber || '',
      schoolName: data.schoolName || '',
      pediatrician: data.pediatrician || '',
      notes: data.notes || '',
      createdAt: now,
      updatedAt: now,
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).child.create({
      data: {
        id,
        caseId,
        firstName: childObj.firstName,
        lastName: childObj.lastName,
        dateOfBirth: childObj.dateOfBirth,
        birthNumber: childObj.birthNumber,
        schoolName: childObj.schoolName,
        pediatrician: childObj.pediatrician,
        notes: childObj.notes,
      },
    });
    await AuditService.recordLog(
      'CHILD_CREATED',
      'ClientCase',
      `Přidáno dítě ${childObj.firstName} ${childObj.lastName} do spisu ${caseId}`,
      requestingUser
    );
    return created;
  }

  public static async updateChild(childId: string, requestingUser: User, data: Partial<CaseChild>): Promise<CaseChild> {
    const prisma = getPrismaClient();

    const child = await prisma.child.findUnique({
      where: {
        id: childId
      }
    });
    const caseId = child ? child.caseId : data.caseId;
    if (caseId) await this.authorizeCaseAccess(caseId, requestingUser);


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const updated = await (prisma).child.update({
      where: { id: childId },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth,
        birthNumber: data.birthNumber,
        schoolName: data.schoolName,
        pediatrician: data.pediatrician,
        notes: data.notes,
        updatedAt: new Date(),
      },
    });
    return updated;
  }

  public static async deleteChild(childId: string, requestingUser: User): Promise<boolean> {
    const prisma = getPrismaClient();

    const child = await prisma.child.findUnique({
      where: {
        id: childId
      }
    });
    if (!child) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(child.caseId, requestingUser);

    if (!prisma)
      throw new Error("Databáze není dostupná.");

    await (prisma).child.delete({ where: { id: childId } });
    return true;
  }

  // ----------------------------------------------------
  // PARTICIPANTS CRUD
  // ----------------------------------------------------
  public static async createParticipant(caseId: string, requestingUser: User, data: Partial<CaseParticipant>): Promise<CaseParticipant> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    const now = new Date().toISOString();
    const id = `part-${Date.now()}`;

    const partObj: CaseParticipant = {
      id,
      caseId,
      name: data.name || '',
      role: data.role || 'MATKA',
      email: data.email || '',
      phone: data.phone || '',
      address: data.address || '',
      institution: data.institution || '',
      notes: data.notes || '',
      createdAt: now,
      updatedAt: now,
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).caseParticipant.create({
      data: {
        id,
        caseId,
        name: partObj.name,
        role: partObj.role,
        email: partObj.email,
        phone: partObj.phone,
        address: partObj.address,
        institution: partObj.institution,
        notes: partObj.notes,
      },
    });
    return created;
  }

  public static async updateParticipant(participantId: string, requestingUser: User, data: Partial<CaseParticipant>): Promise<CaseParticipant> {
    const prisma = getPrismaClient();

    const part = await prisma.caseParticipant.findUnique({
      where: {
        id: participantId
      }
    });
    if (!part) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(part.caseId, requestingUser);


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const updated = await (prisma).caseParticipant.update({
      where: { id: participantId },
      data: {
        name: data.name,
        role: data.role,
        email: data.email,
        phone: data.phone,
        address: data.address,
        institution: data.institution,
        notes: data.notes,
        updatedAt: new Date(),
      },
    });
    return updated;
  }

  public static async deleteParticipant(participantId: string, requestingUser: User): Promise<boolean> {
    const prisma = getPrismaClient();

    const part = await prisma.caseParticipant.findUnique({
      where: {
        id: participantId
      }
    });
    if (!part) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(part.caseId, requestingUser);

    if (!prisma)
      throw new Error("Databáze není dostupná.");

    await (prisma).caseParticipant.delete({ where: { id: participantId } });
    return true;
  }

  // ----------------------------------------------------
  // EVENTS CRUD
}
