import { Router } from 'express';
import { AiContextService } from '../services/aiContextService';
import { INDEXNOW_KEY, INDEXNOW_KEY_PATH } from '../services/indexNow';

// SEO routy vytažené ze server.ts (vlna H/4). Jeden zdroj pravdy:
// AiContextService, skutečné veřejné routy, interní vyloučené.
const router = Router();

// 9. SEO & SITEMAP — jeden zdroj pravdy: AiContextService
// (skutečné veřejné routy včetně podstránek, interní routy vyloučené)
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || 'https://tatovacesta.cz';
router.get('/robots.txt', (_req, res) => {
  res.type('text/plain');
  res.send(AiContextService.generateRobotsTxt(PUBLIC_BASE_URL));
});

router.get('/sitemap.xml', async (_req, res) => {
  try {
    res.type('application/xml');
    res.send(await AiContextService.generateSitemapXml(PUBLIC_BASE_URL));
  } catch (err: any) {
    res.status(500).send('Error generating sitemap');
  }
});

// Veřejný ověřovací klíč IndexNow (Seznam/Bing/Yandex), není to tajemství.
router.get(INDEXNOW_KEY_PATH, (_req, res) => {
  res.type('text/plain');
  res.send(INDEXNOW_KEY);
});

export default router;
