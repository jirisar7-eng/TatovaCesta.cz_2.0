import { Router } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/authMiddleware';
import { ClientCaseService } from '../services/clientCaseService';
import { ClamAvService } from '../services/clamAvService';
import { MinioStorageService } from '../services/minioStorageService';
import { JudgmentParserService } from '../services/judgmentParserService';
import { issueJudgmentScanAttestation } from '../services/scanGate';
import multer from 'multer';
// Limit velikosti: bez něj šlo jedním požadavkem zaplnit paměť serveru.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024, files: 1 } });

import { CarePlanService } from '../services/care/carePlanService';
import { AgeEngine } from '../services/care/ageEngine';
import { GeoRoutingService } from '../services/care/geoRoutingService';
import { AuditService } from '../services/auditService';
import { SubmissionDraftService } from '../services/submissionDraftService';


export function registerCaseCareRoutes(router: Router) {
// ----------------------------------------------------
// CARE & PARENTING HUB ENDPOINTS
// ----------------------------------------------------

function handleCareError(res: any, err: any) {
  const msg = err?.userMessage || err?.message || String(err);
  const code = err?.code || 'ERROR';
  const statusCode = err?.statusCode || (
    msg.includes('DATABASE_UNAVAILABLE') ||
    msg.includes('Databáz') ||
    msg.includes('database') ||
    msg.includes('Database') ||
    msg.includes('dostupná') ? 503 :
    msg.includes('Přístup odepřen') ? 403 :
    msg.includes('nebyl nalezen') || msg.includes('nebylo nalezeno') ? 404 : 400
  );
  return res.status(statusCode).json({ success: false, code, error: msg, message: msg });
}

// GET /api/cases/:caseId/care -> Care Hub summary
router.get('/:caseId/care', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const clientCase = await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const plans = await CarePlanService.getPlansForCase(caseId, req.user!);

    // Calculate age details for all children in this case
    const childrenAges = (clientCase.children || []).map(child => ({
      childId: child.id,
      name: `${child.firstName} ${child.lastName}`.trim(),
      dateOfBirth: child.dateOfBirth,
      age: AgeEngine.calculateAge(child.dateOfBirth),
    }));

    const activePlan = plans.find(p => p.status === 'ACTIVE') || plans[0] || null;

    res.json({
      success: true,
      data: {
        caseId,
        caseTitle: clientCase.title,
        currentCareType: clientCase.currentCareType,
        childrenAges,
        participants: clientCase.participants || [],
        plansCount: plans.length,
        activePlan,
        plans,
      },
    });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// GET /api/cases/:caseId/care/plans -> list care plans
router.get('/:caseId/care/plans', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const plans = await CarePlanService.getPlansForCase(caseId, req.user!);
    res.json({ success: true, data: plans });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/care/plans -> create plan
router.post('/:caseId/care/plans', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const created = await CarePlanService.createPlan(caseId, req.body, req.user!);
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// GET /api/cases/:caseId/care/plans/:id -> get plan detail with days & metrics
router.get('/:caseId/care/plans/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, id } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const plan = await CarePlanService.getPlanById(id, caseId);
    if (!plan) {
      return res.status(404).json({ error: 'Plán péče nebyl nalezen.' });
    }
    res.json({ success: true, data: plan });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// PATCH /api/cases/:caseId/care/plans/:id -> update plan or day overrides
router.patch('/:caseId/care/plans/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, id } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const updated = await CarePlanService.updatePlan(id, caseId, req.body, req.user!);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// DELETE /api/cases/:caseId/care/plans/:id -> delete plan
router.delete('/:caseId/care/plans/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, id } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    await CarePlanService.deletePlan(id, caseId, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/care/simulate -> generate simulation on the fly
router.post('/:caseId/care/simulate', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const simulationResult = CarePlanService.simulate(req.body);
    res.json({ success: true, data: simulationResult });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/care/compare -> multi-variant comparison + optional DB save
router.post('/:caseId/care/compare', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const patterns = req.body.patterns || ['7/7', '2-2-3', '3-4-4-3'];
    const comparisonVariants = CarePlanService.compareVariants(patterns, req.body);

    let savedComparison = null;
    if (req.body.save) {
      savedComparison = await CarePlanService.saveSimulationComparison(
        caseId,
        req.body.title || 'Srovnání modelů péče',
        comparisonVariants,
        req.body.notes,
        req.user!
      );
    }

    res.json({
      success: true,
      data: comparisonVariants,
      savedComparison,
    });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// GET /api/cases/:caseId/care/comparisons -> list saved comparisons
router.get('/:caseId/care/comparisons', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const comparisons = await CarePlanService.getSimulationComparisons(caseId);
    res.json({ success: true, data: comparisons });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// DELETE /api/cases/:caseId/care/comparisons/:id -> delete saved comparison
router.delete('/:caseId/care/comparisons/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, id } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    await CarePlanService.deleteSimulationComparison(id, caseId, req.user!);
    res.json({ success: true });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/care/sync -> sync approved plan to case calendar
router.post('/:caseId/care/sync', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const { planId } = req.body;
    if (!planId) {
      return res.status(400).json({ error: 'Je vyžadováno ID plánu péče (planId).' });
    }
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const syncResult = await CarePlanService.syncPlanToCaseCalendar(planId, caseId, req.user!);
    res.json({ success: true, data: syncResult });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/care/plans/:id/sync -> alias for sync directly by plan ID
router.post('/:caseId/care/plans/:id/sync', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, id } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const syncResult = await CarePlanService.syncPlanToCaseCalendar(id, caseId, req.user!);
    res.json({ success: true, data: syncResult });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/care/geocode -> validate and geocode address
router.post('/:caseId/care/geocode', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const { address } = req.body;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const geo = await GeoRoutingService.geocodeAddress(address);
    res.json({ success: true, data: geo });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/care/route -> calculate route distance and travel time
router.post('/:caseId/care/route', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const { origin, destination } = req.body;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const route = await GeoRoutingService.calculateRoute(origin, destination);
    res.json({ success: true, data: route });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// GET /api/cases/:caseId/care/history -> get care audit logs for this case
router.get('/:caseId/care/history', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const logs = await AuditService.getLogs('CARE_PLAN');
    const caseLogs = logs.filter(l => !l.details || l.details.includes(caseId) || l.details.includes('plán') || l.details.includes('péč') || l.userEmail === req.user!.email);
    res.json({ success: true, data: caseLogs });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/parse-judgment -> parse judgment file or text for central case data
router.post('/:caseId/parse-judgment', upload.single('document') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const file = req.file;
    const { text } = req.body;
    if (!file && !text) {
      return res.status(400).json({ error: 'Musíte nahrát soubor nebo vložit text rozsudku.' });
    }
    // Audit 01, 6. kolo: explicitni ClamAV sken pred parsovanim i uploadem.
    // Infekce i nedostupnost skeneru znamenaji fail-closed odmitnuti;
    // soubor se v takovem pripade vubec neulozi do MinIO.
    if (file) {
      try {
        const scan = await ClamAvService.scanBuffer(file.buffer);
        if (scan.status !== 'CLEAN') throw new Error('ClamAV nepotvrdil cisty soubor.');
      } catch (scanErr: any) {
        return res.status(503).json({
          error: `Antivirová kontrola není dostupná nebo soubor zamítla: ${scanErr?.message || 'neznámá chyba'}`,
          scanStatus: 'REJECTED',
        });
      }
    }

    const extracted = await JudgmentParserService.parseJudgmentFile(file, text);

    let fileMetadata = undefined;
    if (file) {
      let uploadedObject: { bucket: string; objectKey: string } | undefined;
      try {
        const uploadResult = await MinioStorageService.uploadPdf(file.buffer, file.originalname);
        uploadedObject = { bucket: uploadResult.bucket, objectKey: uploadResult.objectKey };
        fileMetadata = {
          fileName: file.originalname,
          fileUrl: uploadResult.pdfUrl,
          s3Bucket: uploadResult.bucket,
          s3ObjectKey: uploadResult.objectKey,
          mimeType: uploadResult.mimeType,
          size: uploadResult.size,
          fileHash: uploadResult.fileHash,
          storageProvider: uploadResult.storageProvider,
          scanStatus: 'CLEAN' as const,
          scanAttestation: undefined as string | undefined,
        };
        // Serverova atestace vazana na hash, uloziste, pripad a uzivatele.
        // Bez ni apply-judgment CLEAN nikdy neuzna.
        fileMetadata.scanAttestation = issueJudgmentScanAttestation(caseId, req.user!.id, fileMetadata);
        if (!fileMetadata.scanAttestation) {
          // Audit 01, 7. kolo: bez HMAC atestace nesmi nahrany soubor
          // zustat v MinIO jako osiřely objekt bez zaznamu v DB.
          await MinioStorageService.deleteObject(uploadedObject.bucket, uploadedObject.objectKey);
          return res.status(503).json({ error: 'Server nemůže vydat atestaci antivirové kontroly, rozsudek nebyl uložen.', scanStatus: 'REJECTED' });
        }
      } catch (uploadErr) {
        if (uploadedObject) {
          await MinioStorageService.deleteObject(uploadedObject.bucket, uploadedObject.objectKey);
        }
        return res.status(503).json({ error: 'Úložiště není dostupné, rozsudek nebyl uložen.' });
      }
    }

    res.json({ success: true, ...extracted, fileMetadata });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/apply-judgment -> apply extracted judgment data to case, child, care plan and calendar
router.post('/:caseId/apply-judgment', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    await ClientCaseService.authorizeCaseAccess(caseId, req.user!);
    const { extractedData, forceApply } = req.body;
    if (!extractedData) {
      return res.status(400).json({ error: 'Chybí extractedData.' });
    }
    const result = await ClientCaseService.applyJudgmentToCase(caseId, req.user!, extractedData, forceApply);
    res.json({ success: true, ...result });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// GET /api/cases/:caseId/judgments -> list all judgments for case with sentences and facts
router.get('/:caseId/judgments', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const judgments = await ClientCaseService.getJudgmentsByCaseId(caseId, req.user!);
    res.json({ success: true, judgments });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// PATCH /api/cases/:caseId/facts/:factId -> override legal fact value with user audit reason
router.patch('/:caseId/facts/:factId', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, factId } = req.params;
    const { newValue, reason } = req.body;
    if (newValue === undefined || newValue === null) {
      return res.status(400).json({ error: 'Musíte zadat novou hodnotu (newValue).' });
    }
    const updatedFact = await ClientCaseService.updateLegalFact(caseId, factId, req.user!, String(newValue), reason || '');
    res.json({ success: true, fact: updatedFact });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// ----------------------------------------------------
// CASE SUBMISSION DRAFTS (FÁZE 21.1)
// ----------------------------------------------------

// GET /api/cases/:caseId/submissions -> list all drafts for case
router.get('/:caseId/submissions', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const drafts = await SubmissionDraftService.getDraftsForCase(caseId, req.user!);
    res.json({ success: true, data: drafts });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/submissions -> create new draft
router.post('/:caseId/submissions', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const draft = await SubmissionDraftService.createDraft(caseId, req.user!, req.body);
    res.status(201).json({ success: true, data: draft });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// GET /api/cases/:caseId/submissions/:draftId -> get single draft with versions
router.get('/:caseId/submissions/:draftId', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, draftId } = req.params;
    const draft = await SubmissionDraftService.getDraftById(caseId, draftId, req.user!);
    res.json({ success: true, data: draft });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// PUT /api/cases/:caseId/submissions/:draftId -> update draft (auto-save / create version)
router.put('/:caseId/submissions/:draftId', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, draftId } = req.params;
    const updated = await SubmissionDraftService.updateDraft(caseId, draftId, req.user!, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// GET /api/cases/:caseId/submissions/:draftId/versions -> get version history of draft
router.get('/:caseId/submissions/:draftId/versions', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, draftId } = req.params;
    const versions = await SubmissionDraftService.getDraftVersions(caseId, draftId, req.user!);
    res.json({ success: true, data: versions });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/submissions/:draftId/rollback -> restore previous version
router.post('/:caseId/submissions/:draftId/rollback', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, draftId } = req.params;
    const { targetVersion } = req.body;
    const rolledBack = await SubmissionDraftService.rollbackDraftVersion(caseId, draftId, Number(targetVersion), req.user!);
    res.json({ success: true, data: rolledBack });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// DELETE /api/cases/:caseId/submissions/:draftId -> delete draft
router.delete('/:caseId/submissions/:draftId', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, draftId } = req.params;
    await SubmissionDraftService.deleteDraft(caseId, draftId, req.user!);
    res.json({ success: true, message: 'Koncept podání byl úspěšně smazán.' });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/submissions/sync -> process offline sync queue item(s)
router.post('/:caseId/submissions/sync', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId } = req.params;
    const { item, items } = req.body;
    const toProcess = items || (item ? [item] : []);

    if (!Array.isArray(toProcess) || toProcess.length === 0) {
      return res.status(400).json({ success: false, error: 'Chybí operace ke synchronizaci.' });
    }

    const results = [];
    for (const op of toProcess) {
      const resOp = await SubmissionDraftService.processSyncOperation(caseId, req.user!, op);
      results.push(resOp);
    }

    const hasConflict = results.some(r => r.status === 'CONFLICT');
    const statusCode = hasConflict ? 409 : 200;
    res.status(statusCode).json({ success: true, data: results });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

// POST /api/cases/:caseId/submissions/:draftId/resolve-conflict -> resolve version conflict (LOCAL vs SERVER)
router.post('/:caseId/submissions/:draftId/resolve-conflict', async (req: AuthenticatedRequest, res) => {
  try {
    const { caseId, draftId } = req.params;
    const { resolution, localPayload } = req.body;

    if (!resolution || !['LOCAL', 'SERVER'].includes(resolution)) {
      return res.status(400).json({ success: false, error: 'Neplatný požadavek na vyřešení konfliktu. Povolené hodnoty: LOCAL, SERVER.' });
    }

    const resolved = await SubmissionDraftService.resolveConflict(caseId, draftId, req.user!, resolution, localPayload);
    res.json({ success: true, data: resolved });
  } catch (err: any) {
    handleCareError(res, err);
  }
});

}
