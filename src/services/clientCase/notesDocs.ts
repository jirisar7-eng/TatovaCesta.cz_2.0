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

export class NotesDocsCase extends CaseCore {
  // ----------------------------------------------------
  public static async createNote(caseId: string, requestingUser: User, data: Partial<CaseNote>): Promise<CaseNote> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    const now = new Date().toISOString();
    const id = `note-${Date.now()}`;

    const noteObj: CaseNote = {
      id,
      caseId,
      createdBy: requestingUser.id,
      title: data.title || 'Nová poznámka',
      content: data.content || '',
      category: data.category || 'GENERAL',
      visibility: data.visibility || 'PRIVATE',
      createdAt: now,
      updatedAt: now,
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).caseNote.create({
      data: {
        id,
        caseId,
        createdBy: requestingUser.id,
        title: noteObj.title,
        content: noteObj.content,
        category: noteObj.category,
        visibility: noteObj.visibility,
      },
    });
    return created;
  }

  public static async updateNote(noteId: string, requestingUser: User, data: Partial<CaseNote>): Promise<CaseNote> {
    const prisma = getPrismaClient();

    const note = await prisma.caseNote.findUnique({
      where: {
        id: noteId
      }
    });
    if (!note) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(note.caseId, requestingUser);


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const updated = await (prisma).caseNote.update({
      where: { id: noteId },
      data: {
        title: data.title,
        content: data.content,
        category: data.category,
        visibility: data.visibility,
        updatedAt: new Date(),
      },
    });
    return updated;
  }

  public static async deleteNote(noteId: string, requestingUser: User): Promise<boolean> {
    const prisma = getPrismaClient();

    const note = await prisma.caseNote.findUnique({
      where: {
        id: noteId
      }
    });
    if (!note) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(note.caseId, requestingUser);

    if (!prisma)
      throw new Error("Databáze není dostupná.");

    await (prisma).caseNote.delete({ where: { id: noteId } });
    return true;
  }

  // ----------------------------------------------------
  // DOCUMENTS CRUD
  // ----------------------------------------------------
  public static async createDocument(caseId: string, requestingUser: User, data: Partial<CaseDocument>): Promise<CaseDocument> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    if (!data.name || !data.s3ObjectKey || !data.fileHash || !data.size) throw new Error('Dokument nemá skutečný uložený soubor.');
    const now = new Date().toISOString();
    const id = `doc-${Date.now()}`;

    const docObj: CaseDocument = {
      id,
      caseId,
      uploadedBy: requestingUser.id,
      name: data.name || '',
      category: data.category || 'OTHER',
      fileUrl: data.fileUrl || '',
      s3Bucket: data.s3Bucket || '',
      s3ObjectKey: data.s3ObjectKey || '',
      fileType: data.fileType || 'pdf',
      mimeType: data.mimeType || 'application/pdf',
      size: data.size || 0,
      fileHash: data.fileHash || '',
      storageProvider: data.storageProvider || 'MinIO',
      scanStatus: data.scanStatus || 'NOT_SCANNED',
      notes: data.notes || '',
      createdAt: now,
      updatedAt: now,
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).caseDocument.create({
      data: {
        id,
        caseId,
        uploadedBy: requestingUser.id,
        name: docObj.name,
        category: docObj.category,
        fileUrl: docObj.fileUrl,
        s3Bucket: docObj.s3Bucket,
        s3ObjectKey: docObj.s3ObjectKey,
        fileType: docObj.fileType,
        mimeType: docObj.mimeType,
        size: docObj.size,
        fileHash: docObj.fileHash,
        storageProvider: docObj.storageProvider,
        scanStatus: docObj.scanStatus,
        notes: docObj.notes,
      },
    });
    await AuditService.recordLog(
      'DOCUMENT_UPLOADED',
      'ClientCase',
      `Nahrán dokument "${docObj.name}" do spisu ${caseId}`,
      requestingUser
    );
    return created;
  }

  public static async deleteDocument(docId: string, requestingUser: User): Promise<boolean> {
    const prisma = getPrismaClient();

    const doc = await prisma.caseDocument.findUnique({
      where: {
        id: docId
      }
    });
    if (!doc) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(doc.caseId, requestingUser);

    if (!prisma)
      throw new Error("Databáze není dostupná.");

    await (prisma).caseDocument.delete({ where: { id: docId } });
    return true;
  }

  // ----------------------------------------------------
  // EVIDENCE CRUD
  // ----------------------------------------------------
  public static async createEvidence(caseId: string, requestingUser: User, data: Partial<CaseEvidence>): Promise<CaseEvidence> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    const now = new Date().toISOString();
    const id = `evi-${Date.now()}`;

    const eviObj: CaseEvidence = {
      id,
      caseId,
      createdBy: requestingUser.id,
      title: data.title || '',
      description: data.description || '',
      date: data.date || now,
      type: data.type || 'DOCUMENT',
      documentId: data.documentId,
      eventId: data.eventId,
      relevance: data.relevance || '',
      createdAt: now,
      updatedAt: now,
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).caseEvidence.create({
      data: {
        id,
        caseId,
        createdBy: requestingUser.id,
        title: eviObj.title,
        description: eviObj.description,
        date: eviObj.date ? new Date(eviObj.date) : null,
        type: eviObj.type,
        documentId: eviObj.documentId || null,
        eventId: eviObj.eventId || null,
        relevance: eviObj.relevance,
      },
      include: { document: true, event: true },
    });
    return created;
  }

  public static async deleteEvidence(evidenceId: string, requestingUser: User): Promise<boolean> {
    const prisma = getPrismaClient();

    const evi = await prisma.caseEvidence.findUnique({
      where: {
        id: evidenceId
      }
    });
    if (!evi) throw new Error('Záznam nebyl nalezen.'); await this.authorizeCaseAccess(evi.caseId, requestingUser);

    if (!prisma)
      throw new Error("Databáze není dostupná.");

    await (prisma).caseEvidence.delete({ where: { id: evidenceId } });
    return true;
  }

  // ----------------------------------------------------
  // CARE ARRANGEMENTS CRUD
}
