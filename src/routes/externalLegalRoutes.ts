import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth, requireRole } from '../middleware/authMiddleware';
import { eurLexConnector } from '../services/externalLegal/eurLexConnector';
import { hudocConnector } from '../services/externalLegal/hudocConnector';
import { isdsConnector } from '../services/externalLegal/isdsConnector';
import { mapyService } from '../services/mapyService';

// Externí právní zdroje mimo státní správu ČR (19. 12. 2026): EUR-Lex,
// HUDOC (ESLP) a Seznam datových schránek. Jen bezplatné veřejné zdroje
// bez klíče; odpovědi nesou označení externího zdroje a odkaz na originál.
const router = Router();

const limiter = process.env.NODE_ENV === 'test'
  ? ((_req: any, _res: any, next: any) => next())
  : rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

router.get('/external-legal/eurlex', limiter, async (req, res) => {
  const q = String(req.query.q || '').trim();
  const result = q ? await eurLexConnector.search(q) : await eurLexConnector.curated();
  res.status(result.success ? 200 : 502).json(result);
});

router.get('/external-legal/hudoc', limiter, async (req, res) => {
  const result = await hudocConnector.search(String(req.query.q || 'rodinný život'), {
    czechOnly: req.query.cze === '1',
    article: String(req.query.article || '8'),
  });
  res.status(result.success ? 200 : 502).json(result);
});

router.get('/external-legal/isds/verify', limiter, async (req, res) => {
  const result = await isdsConnector.verify({
    id: req.query.id ? String(req.query.id) : undefined,
    ico: req.query.ico ? String(req.query.ico) : undefined,
    name: req.query.name ? String(req.query.name) : undefined,
  });
  res.status(result.success ? 200 : 400).json(result);
});

// Pravdivý stav konektorů pro administraci (Státní data & API Hub).
router.get('/admin/external-legal/status', requireAuth as any, requireRole('ADMIN') as any, async (_req, res) => {
  res.json({
    success: true,
    connectors: [eurLexConnector.status(), hudocConnector.status(), isdsConnector.status(), await mapyService.status()],
  });
});

export default router;
