import express from 'express';
import { isPrismaAvailable, prisma } from '../db/prisma';
import { requireAuth, AuthenticatedRequest } from '../middleware/authMiddleware';

// Deník předávání (/api/incidents) a osobní spis (/api/case-files).
// CoParent P0 (18. 12. 2026): modely IncidentRecord a CaseFile existují
// v prisma/schema.prisma + migraci 20261218_coparent_p0_p1. Žádné falešné
// 201 — když model/DB chybí, vracíme 503 a nic nepředstíráme.

const router = express.Router();

const INCIDENT_CATEGORIES = ['handover', 'incident', 'note'] as const;
const CASE_FILE_CATEGORIES = ['agreement', 'communication', 'biff_communication', 'document', 'other'] as const;

function delegateOr503(res: express.Response, name: 'incidentRecord' | 'caseFile') {
  const p = prisma as any;
  if (!isPrismaAvailable() || !p) {
    res.status(503).json({ success: false, error: 'Databáze není dostupná. Záznam nebyl uložen.' });
    return null;
  }
  const d = p[name];
  if (!d) {
    res.status(503).json({
      success: false,
      error: `Model ${name} není dostupný (chybí migrace?). Záznam nebyl uložen.`,
    });
    return null;
  }
  return d;
}

router.get('/api/incidents', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const incidentDelegate = delegateOr503(res, 'incidentRecord');
    if (!incidentDelegate) return;
    const userId = (req.user as any).id;
    const category = req.query.category as string | undefined;
    const whereClause: any = { userId };
    if (category) whereClause.category = category;
    const incidents = await incidentDelegate.findMany({
      where: whereClause,
      orderBy: { date: 'desc' },
    });
    return res.json({ success: true, data: incidents });
  } catch (err: any) {
    console.error('[incidents GET error]:', err);
    res.status(500).json({ success: false, error: 'Chyba při načítání záznamů.' });
  }
});

router.post('/api/incidents', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const incidentDelegate = delegateOr503(res, 'incidentRecord');
    if (!incidentDelegate) return;
    const userId = (req.user as any).id;
    const { title, description, date, category } = req.body || {};

    if (!title?.trim()) {
      return res.status(400).json({ success: false, error: 'Chybí název záznamu.' });
    }
    const cat = category || 'handover';
    if (!(INCIDENT_CATEGORIES as readonly string[]).includes(cat)) {
      return res.status(400).json({ success: false, error: 'Neplatná kategorie záznamu.' });
    }
    const parsedDate = date ? new Date(date) : new Date();
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ success: false, error: 'Neplatné datum záznamu.' });
    }
    if (description && String(description).length > 10000) {
      return res.status(400).json({ success: false, error: 'Popis je příliš dlouhý (max. 10000 znaků).' });
    }

    const created = await incidentDelegate.create({
      data: {
        userId,
        title: String(title).trim().slice(0, 300),
        description: description ? String(description) : '',
        date: parsedDate,
        category: cat,
      },
    });
    return res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    console.error('[incidents POST error]:', err);
    res.status(500).json({ success: false, error: 'Záznam se nepodařilo uložit.' });
  }
});

router.delete('/api/incidents/:id', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const incidentDelegate = delegateOr503(res, 'incidentRecord');
    if (!incidentDelegate) return;
    const userId = (req.user as any).id;
    const { id } = req.params;
    const existing = await incidentDelegate.findFirst({ where: { id, userId } });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Záznam nebyl nalezen nebo k němu nemáte přístup.' });
    }
    await incidentDelegate.delete({ where: { id } });
    return res.json({ success: true });
  } catch (err: any) {
    console.error('[incidents DELETE error]:', err);
    res.status(500).json({ success: false, error: 'Záznam se nepodařilo smazat.' });
  }
});

// --- CASE FILES (OSOBNÍ SPIS) ENDPOINTS ---
router.get('/api/case-files', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const caseFileDelegate = delegateOr503(res, 'caseFile');
    if (!caseFileDelegate) return;
    const userId = (req.user as any).id;
    const category = req.query.category as string | undefined;
    const whereClause: any = { userId };
    if (category) whereClause.category = category;
    const files = await caseFileDelegate.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ success: true, data: files });
  } catch (err: any) {
    console.error('[case-files GET error]:', err);
    res.status(500).json({ success: false, error: 'Chyba při načítání spisu.' });
  }
});

router.post('/api/case-files', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const caseFileDelegate = delegateOr503(res, 'caseFile');
    if (!caseFileDelegate) return;
    const userId = (req.user as any).id;
    const { title, category, content, fileUrl } = req.body || {};

    if (!title?.trim() || (!content?.trim() && !fileUrl)) {
      return res.status(400).json({ success: false, error: 'Chybí název nebo obsah spisu.' });
    }
    const cat = category || 'agreement';
    if (!(CASE_FILE_CATEGORIES as readonly string[]).includes(cat)) {
      return res.status(400).json({ success: false, error: 'Neplatná kategorie spisu.' });
    }
    if (content && String(content).length > 50000) {
      return res.status(400).json({ success: false, error: 'Obsah je příliš dlouhý (max. 50000 znaků).' });
    }

    const created = await caseFileDelegate.create({
      data: {
        userId,
        title: String(title).trim().slice(0, 300),
        category: cat === 'biff_communication' ? 'communication' : cat,
        content: content ? String(content) : '',
        fileUrl: fileUrl ? String(fileUrl).slice(0, 2000) : null,
      },
    });
    return res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    console.error('[case-files POST error]:', err);
    res.status(500).json({ success: false, error: 'Záznam se nepodařilo uložit do spisu.' });
  }
});

router.delete('/api/case-files/:id', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const caseFileDelegate = delegateOr503(res, 'caseFile');
    if (!caseFileDelegate) return;
    const userId = (req.user as any).id;
    const { id } = req.params;
    const existing = await caseFileDelegate.findFirst({ where: { id, userId } });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Záznam nebyl nalezen nebo k němu nemáte přístup.' });
    }
    await caseFileDelegate.delete({ where: { id } });
    return res.json({ success: true });
  } catch (err: any) {
    console.error('[case-files DELETE error]:', err);
    res.status(500).json({ success: false, error: 'Záznam se nepodařilo smazat ze spisu.' });
  }
});

export default router;
