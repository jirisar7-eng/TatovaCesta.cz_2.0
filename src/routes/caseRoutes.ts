import { Router } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/authMiddleware';
import { ClientCaseService } from '../services/clientCaseService';
import { ClamAvService } from '../services/clamAvService';
import { MinioStorageService } from '../services/minioStorageService';
import { JudgmentParserService } from '../services/judgmentParserService';
import multer from 'multer';

import { CarePlanService } from '../services/care/carePlanService';
import { AgeEngine } from '../services/care/ageEngine';
import { GeoRoutingService } from '../services/care/geoRoutingService';
import { AuditService } from '../services/auditService';
import { SubmissionDraftService } from '../services/submissionDraftService';
import { requireOrionAuth } from '../middleware/orionAuthMiddleware';

// Limit velikosti: bez něj šlo jedním požadavkem zaplnit paměť serveru.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024, files: 1 } });
import { registerCaseCareRoutes } from './caseCareRoutes';
import { normalizeFamilyCalendarScope, familyCalendarToIcs } from '../services/familyCalendar/familyCalendarModel';
const router = Router();

// Apply requireAuth to all /api/cases routes
router.use(requireAuth as any);

// ----------------------------------------------------
// CASES MAIN CRUD
// ----------------------------------------------------

// GET /api/cases -> list user's cases (or default active case)
router.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const targetUserId = (req.query.userId as string) || req.user!.id;
    const cases = await ClientCaseService.getCasesForUser(targetUserId, req.user!);
    res.json({ success: true, data: cases });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 500).json({ error: err.message });
  }
});

// GET /api/cases/:caseId -> full details of single case
router.get('/:caseId', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const fullCase = await ClientCaseService.getCaseById(caseId, req.user!);
    if (!fullCase) {
      return res.status(404).json({ error: 'Případ nebyl nalezen.' });
    }
    res.json({ success: true, data: fullCase });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 500).json({ error: err.message });
  }
});

// POST /api/cases -> create new case for user
router.post('/', async (req: AuthenticatedRequest, res) => {
  try {
    const created = await ClientCaseService.createDefaultCaseForUser(req.user!.id, req.user!, req.body || {});
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/cases/fictional -> fiktivní ukázkový spis se vymyšlenými údaji
router.post('/fictional', async (req: AuthenticatedRequest, res) => {
  try {
    const created = await ClientCaseService.createFictionalCase(req.user!);
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/cases/:caseId -> smazání vlastního spisu
router.delete('/:caseId', async (req: AuthenticatedRequest, res) => {
  try {
    await ClientCaseService.deleteCase(req.params.caseId, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// PUT /api/cases/:caseId -> update case basic info
router.put('/:caseId', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const updated = await ClientCaseService.updateCase(caseId, req.user!, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// CHILDREN
// ----------------------------------------------------
router.post('/:caseId/children', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const child = await ClientCaseService.createChild(caseId, req.user!, req.body);
    res.status(201).json({ success: true, data: child });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.put('/children/:childId', async (req: AuthenticatedRequest, res) => {
  try {
    const { childId } = req.params;
    const updated = await ClientCaseService.updateChild(childId, req.user!, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.delete('/children/:childId', async (req: AuthenticatedRequest, res) => {
  try {
    const { childId } = req.params;
    await ClientCaseService.deleteChild(childId, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// PARTICIPANTS
// ----------------------------------------------------
router.post('/:caseId/participants', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const participant = await ClientCaseService.createParticipant(caseId, req.user!, req.body);
    res.status(201).json({ success: true, data: participant });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.put('/participants/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const updated = await ClientCaseService.updateParticipant(id, req.user!, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.delete('/participants/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    await ClientCaseService.deleteParticipant(id, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// EVENTS
// ----------------------------------------------------
router.post('/:caseId/events', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const evt = await ClientCaseService.createEvent(caseId, req.user!, req.body);
    res.status(201).json({ success: true, data: evt });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.put('/events/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const updated = await ClientCaseService.updateEvent(id, req.user!, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.delete('/events/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    await ClientCaseService.deleteEvent(id, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// DEADLINES
// ----------------------------------------------------
router.post('/:caseId/deadlines', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const deadline = await ClientCaseService.createDeadline(caseId, req.user!, req.body);
    res.status(201).json({ success: true, data: deadline });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.patch('/deadlines/:id/toggle', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const updated = await ClientCaseService.toggleDeadline(id, req.user!);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.delete('/deadlines/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    await ClientCaseService.deleteDeadline(id, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// TASKS
// ----------------------------------------------------
router.post('/:caseId/tasks', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const task = await ClientCaseService.createTask(caseId, req.user!, req.body);
    res.status(201).json({ success: true, data: task });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.put('/tasks/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const updated = await ClientCaseService.updateTask(id, req.user!, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.delete('/tasks/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    await ClientCaseService.deleteTask(id, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// NOTES
// ----------------------------------------------------
router.post('/:caseId/notes', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const note = await ClientCaseService.createNote(caseId, req.user!, req.body);
    res.status(201).json({ success: true, data: note });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.put('/notes/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const updated = await ClientCaseService.updateNote(id, req.user!, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.delete('/notes/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    await ClientCaseService.deleteNote(id, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// DOCUMENTS & UPLOAD (with ClamAV + MinIO / S3)
// ----------------------------------------------------
router.post('/:caseId/documents', async (req: AuthenticatedRequest, res) => {
  let uploadedKey: string | null = null;
  let uploadedBucket: string | null = null;
  try {
    const { caseId } = req.params;
    const { fileName, fileData, category, notes, mimeType } = req.body;
    if (!fileName || !fileData) return res.status(400).json({ error: 'Chybí skutečný soubor dokumentu.' });
    const base64Clean = fileData.includes('base64,') ? fileData.split('base64,')[1] : fileData;
    if (!/^[A-Za-z0-9+/=\s]+$/.test(base64Clean)) return res.status(400).json({ error: 'Soubor nemá platný formát.' });
    const buffer = Buffer.from(base64Clean, 'base64');
    if (!buffer.length) return res.status(400).json({ error: 'Soubor je prázdný.' });
    if (buffer.length > 25 * 1024 * 1024) return res.status(413).json({ error: 'Soubor přesahuje 25 MB.' });
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    try { await ClamAvService.scanBuffer(buffer); }
    catch (scanErr: any) { return res.status(503).json({ error: `Antivirová kontrola není dostupná nebo soubor zamítla: ${scanErr.message}`, scanStatus: 'REJECTED' }); }
    let uploadResult;
    try { uploadResult = await MinioStorageService.uploadPdf(buffer, fileName); }
    catch { return res.status(503).json({ error: 'Úložiště dokumentů není dostupné, dokument nebyl uložen.' }); }
    uploadedKey = uploadResult.objectKey; uploadedBucket = uploadResult.bucket;
    const doc = await ClientCaseService.createDocument(caseId, req.user!, {
      name: fileName, category: category || 'OTHER', fileUrl: uploadResult.pdfUrl,
      s3Bucket: uploadResult.bucket, s3ObjectKey: uploadResult.objectKey,
      fileType: fileName.split('.').pop() || 'bin', mimeType: mimeType || uploadResult.mimeType,
      size: buffer.length, fileHash: uploadResult.fileHash, notes: notes || '', scanStatus: 'CLEAN',
    });
    res.status(201).json({ success: true, data: doc });
  } catch (err: any) {
    if (uploadedBucket && uploadedKey) await MinioStorageService.deleteObject(uploadedBucket, uploadedKey).catch(() => {});
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 500).json({ error: err.message });
  }
});

router.delete('/documents/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    await ClientCaseService.deleteDocument(id, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// EVIDENCE
// ----------------------------------------------------
router.post('/:caseId/evidence', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const evi = await ClientCaseService.createEvidence(caseId, req.user!, req.body);
    res.status(201).json({ success: true, data: evi });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.delete('/evidence/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    await ClientCaseService.deleteEvidence(id, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// CARE ARRANGEMENTS & COMMUNICATIONS
// ----------------------------------------------------
router.post('/:caseId/care-arrangements', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const care = await ClientCaseService.createCareArrangement(caseId, req.user!, req.body);
    res.status(201).json({ success: true, data: care });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

router.post('/:caseId/communications', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const comm = await ClientCaseService.createCommunication(caseId, req.user!, req.body);
    res.status(201).json({ success: true, data: comm });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

// ----------------------------------------------------
// TIMELINE & EXPORT
// ----------------------------------------------------
router.get('/:caseId/timeline', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const timeline = await ClientCaseService.getTimeline(caseId, req.user!);
    res.json({ success: true, data: timeline });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 500).json({ error: err.message });
  }
});

router.get('/:caseId/export', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const exported = await ClientCaseService.generateCaseExport(caseId, req.user!);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="spis_${caseId}_export.json"`);
    res.json({ success: true, data: exported });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// RODINNÝ KALENDÁŘ A RITUÁLY — propojení s osobní složkou.
// Export i import jen pro majitele spisu; rozsah sdílení volí uživatel.
// ----------------------------------------------------
router.get('/:caseId/family-calendar', async (req: AuthenticatedRequest, res) => {
  try {
    const feed = await ClientCaseService.exportFamilyCalendar(
      req.params.caseId, req.user!, normalizeFamilyCalendarScope(req.query.scope),
    );
    res.json({ success: true, data: feed });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 500).json({ error: err.message });
  }
});

router.get('/:caseId/family-calendar.ics', async (req: AuthenticatedRequest, res) => {
  try {
    const feed = await ClientCaseService.exportFamilyCalendar(
      req.params.caseId, req.user!, normalizeFamilyCalendarScope(req.query.scope),
    );
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rodinny-kalendar.ics"');
    res.setHeader('Cache-Control', 'no-store');
    res.send(familyCalendarToIcs(feed));
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 500).json({ error: err.message });
  }
});

router.post('/:caseId/family-calendar/import', async (req: AuthenticatedRequest, res) => {
  try {
    const input = typeof req.body?.content === 'string' ? req.body.content : req.body;
    if (typeof input === 'string' && input.length > 1024 * 1024) {
      return res.status(413).json({ error: 'Import je příliš velký (max. 1 MB).' });
    }
    const result = await ClientCaseService.importFamilyCalendar(req.params.caseId, req.user!, input);
    res.status(201).json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.message?.includes('Přístup odepřen') ? 403 : 400).json({ error: err.message });
  }
});

registerCaseCareRoutes(router);

export default router;
