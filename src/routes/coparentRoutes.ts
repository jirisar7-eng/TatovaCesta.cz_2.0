import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/authMiddleware';
import { CoParentController } from '../controllers/coparentController';
import multer from 'multer';

// Limit velikosti: bez něj šlo jedním požadavkem zaplnit paměť serveru.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024, files: 1 } });
const router = Router();

// Pozvánky: IP limit vedle limitu 5/hod na zvoucího v CoParentService.
// Přijímání kódů limitujeme proti hádání kódu.
const inviteCreateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Příliš mnoho pozvánek. Zkuste to prosím později.' },
});
const inviteAcceptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Příliš mnoho pokusů o přijetí pozvánky. Zkuste to prosím později.' },
});

// Apply authentication to all CoParent routes
router.use(requireAuth as any);

router.get('/space', CoParentController.getSpace);
router.get('/spaces', CoParentController.listSpaces);
router.get('/dashboard', CoParentController.getDashboard);
router.put('/conflict-mode', CoParentController.updateConflictMode);
router.post('/requests', CoParentController.createRequest);
router.put('/requests/status', CoParentController.updateRequestStatus);
router.post('/messages', CoParentController.sendMessage);
router.get('/export', CoParentController.exportAuditData);
router.post('/expenses', CoParentController.createExpense);
router.put('/expenses/status', CoParentController.updateExpenseStatus);
router.post('/agreements', CoParentController.createAgreement);
router.post('/agreements/:id/revise', CoParentController.reviseAgreement);
router.post('/invite/create', inviteCreateLimiter as any, CoParentController.createInvite);
router.post('/invite/accept', inviteAcceptLimiter as any, CoParentController.acceptInvite);
router.get('/members', CoParentController.getMembers);
router.get('/invite/pending', CoParentController.listPendingInvites);
router.post('/invite/revoke', CoParentController.revokeInvite);
router.post('/invite/resend', inviteCreateLimiter as any, CoParentController.resendInvite);
router.post('/members/remove', CoParentController.removeMember);
router.post('/children', CoParentController.addChild);
router.post('/events', CoParentController.createEvent);
router.post('/handovers', CoParentController.createHandover);
router.post('/items', CoParentController.createItem);
router.post('/daily-updates', CoParentController.createDailyUpdate);
router.post('/documents', CoParentController.createDocument);
router.post('/parse-judgment', upload.single('document') as any, CoParentController.parseJudgment);
router.post('/apply-judgment', CoParentController.applyJudgmentSetup);

export default router;
