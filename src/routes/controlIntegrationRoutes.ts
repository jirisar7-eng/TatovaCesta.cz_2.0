// Endpointy napojení na Synthesis Control:
//  - GET  /api/version                     veřejná verze (rozcestník/status)
//  - GET  /api/admin/control/registration  registrační manifest + stav (ADMIN)
//  - POST /api/admin/control/audit-report  ruční hlášení auditů (ADMIN)
// Veřejný health je GET /api/health v server.ts. Registrace ani
// hlášení nikdy nevrací hodnoty klíčů a bez nastaveného Controlu
// se nic nevolá (fail-closed, pravdivé „neodesláno“).
import { Router, RequestHandler, Response } from 'express';
import { requireAuth, requireRole, AuthenticatedRequest } from '../middleware/authMiddleware';
import { getAppVersion, PROJECT_SLUG } from '../config/appVersion';
import { applyStatusCors } from '../config/statusCors';
import {
  buildProjectRegistrationManifest,
  controlConfigStatus,
  reportAuditStatus,
} from '../services/synthesisControlClient';
import { ReleaseGateService } from '../services/audit/releaseGateService';
import { buildAuditStatusReport } from '../services/audit/controlAuditReport';

export interface ControlIntegrationDeps {
  adminGuard: RequestHandler[];
  evaluateReleaseGate: typeof ReleaseGateService.evaluateReleaseGate;
  reportAuditStatus: typeof reportAuditStatus;
}

const defaultDeps: ControlIntegrationDeps = {
  adminGuard: [requireAuth as any, requireRole('ADMIN') as any],
  // Bez evidence z požadavku: stav UNKNOWN je pravdivý,
  // VERIFIED si nesmí nikdo připsat parametrem.
  evaluateReleaseGate: () => ReleaseGateService.evaluateReleaseGate(),
  reportAuditStatus,
};

export function createControlIntegrationRouter(
  deps: ControlIntegrationDeps = defaultDeps,
): Router {
  const router = Router();

  router.get('/api/version', (req, res: Response) => {
    applyStatusCors(req as any, res as any);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      project: PROJECT_SLUG,
      name: 'Táta má právo',
      version: getAppVersion(),
      status: 'ok',
      healthPath: '/api/health',
      versionPath: '/api/version',
    });
  });

  router.get(
    '/api/admin/control/registration',
    ...deps.adminGuard,
    (_req: AuthenticatedRequest, res: Response) => {
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        success: true,
        data: {
          manifest: buildProjectRegistrationManifest(getAppVersion()),
          control: controlConfigStatus(),
          // Založení a aktivaci projektu dělá neomezený
          // administrátor v Controlu; tento portál projekt
          // sám nezakládá ani neaktivuje.
          registration: 'manual-in-control',
        },
      });
    },
  );

  router.post(
    '/api/admin/control/audit-report',
    ...deps.adminGuard,
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const version = getAppVersion();
        const result = await deps.evaluateReleaseGate();
        const report = buildAuditStatusReport(result, version);
        const delivery = await deps.reportAuditStatus(report);
        res.setHeader('Cache-Control', 'no-store');
        if (!delivery.sent) {
          return res.status(503).json({
            success: false,
            error: 'reason' in delivery && delivery.reason === 'not_configured'
              ? 'Synthesis Control není nastavený (chybí env nebo API klíč); hlášení nebylo odesláno.'
              : 'Synthesis Control hlášení auditů nepřijal; nebylo odesláno.',
            data: { report, delivery },
          });
        }
        return res.json({ success: true, data: { report, delivery } });
      } catch {
        return res.status(500).json({
          success: false,
          error: 'Hlášení stavu auditů se nepodařilo sestavit.',
        });
      }
    },
  );

  return router;
}

export default createControlIntegrationRouter();
