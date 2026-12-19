import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { CoParentService, CoParentError, stripSensitive } from '../services/coparentService';
import { CoParentSharingService } from '../services/coparentSharing';
import { JudgmentParserService } from '../services/judgmentParserService';

// CoParent P0/P1: každá operace jde přes CoParentService, která ověřuje
// členství prostoru a vrací jen sanitizovaná data (bez passwordHash/TOTP).

function handleError(res: Response, err: any, fallback: string) {
  const status = err instanceof CoParentError ? err.statusCode : (err?.statusCode || 500);
  if (status >= 500) console.error('[CoParentController error]:', err);
  return res.status(status).json({
    success: false,
    message: status >= 500 ? fallback : (err.message || fallback),
    error: status >= 500 ? fallback : (err.message || fallback),
  });
}

export class CoParentController {
  public static async getSpace(req: AuthenticatedRequest, res: Response) {
    try {
      const space = await CoParentService.getOrCreateSpace(req.user! as any, (req.query.spaceId as string) || undefined);
      res.json({ success: true, space: stripSensitive(space) });
    } catch (err: any) {
      handleError(res, err, 'Chyba při inicializaci prostoru.');
    }
  }

  public static async getDashboard(req: AuthenticatedRequest, res: Response) {
    try {
      const requestedSpaceId = (req.query.spaceId as string) || undefined;
      let spaceId = requestedSpaceId;
      if (!spaceId) {
        const space: any = await CoParentService.getOrCreateSpace(req.user! as any);
        spaceId = space.id;
      }
      const dashboard = await CoParentService.getDashboard(spaceId!, req.user!.id);
      res.json({ success: true, ...dashboard });
    } catch (err: any) {
      handleError(res, err, 'Chyba při načítání dashboardu.');
    }
  }

  public static async updateConflictMode(req: AuthenticatedRequest, res: Response) {
    try {
      const { spaceId, conflictMode } = req.body || {};
      if (!spaceId || !conflictMode) {
        return res.status(400).json({ success: false, message: 'Chybí spaceId nebo conflictMode.' });
      }
      const updated = await CoParentService.updateConflictMode(spaceId, conflictMode, req.user! as any);
      res.json({ success: true, space: updated, conflictMode: (updated as any).conflictMode });
    } catch (err: any) {
      handleError(res, err, 'Chyba při aktualizaci režimu konfliktu.');
    }
  }

  public static async createRequest(req: AuthenticatedRequest, res: Response) {
    try {
      const { spaceId, type, details } = req.body || {};
      if (!spaceId || !type || !details) {
        return res.status(400).json({ success: false, message: 'Chybí povinná pole (spaceId, type, details).' });
      }
      const request = await CoParentService.createRequest(spaceId, req.user!.id, type, details);
      res.status(201).json({ success: true, request });
    } catch (err: any) {
      handleError(res, err, 'Chyba při vytváření žádosti.');
    }
  }

  public static async updateRequestStatus(req: AuthenticatedRequest, res: Response) {
    try {
      const { requestId, status } = req.body || {};
      if (!requestId || !status) {
        return res.status(400).json({ success: false, message: 'Chybí requestId nebo status.' });
      }
      const updated = await CoParentService.updateRequestStatus(requestId, req.user!.id, status);
      res.json({ success: true, request: updated });
    } catch (err: any) {
      handleError(res, err, 'Chyba při rozhodování o žádosti.');
    }
  }

  public static async sendMessage(req: AuthenticatedRequest, res: Response) {
    try {
      const { spaceId, content } = req.body || {};
      if (!spaceId || !content) {
        return res.status(400).json({ success: false, message: 'Chybí spaceId nebo content.' });
      }
      const message = await CoParentService.sendMessage(spaceId, req.user!.id, content);
      res.status(201).json({ success: true, message });
    } catch (err: any) {
      handleError(res, err, 'Chyba při odesílání zprávy.');
    }
  }

  public static async exportAuditData(req: AuthenticatedRequest, res: Response) {
    try {
      const spaceId = req.query.spaceId as string;
      if (!spaceId) {
        return res.status(400).json({ success: false, message: 'Chybí parametr spaceId.' });
      }
      const exportData = await CoParentService.exportAuditData(spaceId, req.user!.id);
      res.json({ success: true, ...exportData });
    } catch (err: any) {
      handleError(res, err, 'Chyba při exportu záznamů.');
    }
  }

  public static async createExpense(req: AuthenticatedRequest, res: Response) {
    try {
      const { spaceId, title, amount, currency, category, receiptUrl } = req.body || {};
      if (!spaceId || !title || amount === undefined) {
        return res.status(400).json({ success: false, message: 'Chybí povinná pole pro výdaj.' });
      }
      const expense = await CoParentService.createExpense(spaceId, req.user!.id, {
        title, amount, currency, category, receiptUrl,
      });
      res.status(201).json({ success: true, expense });
    } catch (err: any) {
      handleError(res, err, 'Chyba při vytváření výdaje.');
    }
  }

  public static async updateExpenseStatus(req: AuthenticatedRequest, res: Response) {
    try {
      const { expenseId, status } = req.body || {};
      if (!expenseId || !status) {
        return res.status(400).json({ success: false, message: 'Chybí expenseId nebo status.' });
      }
      const updated = await CoParentService.updateExpenseStatus(expenseId, req.user!.id, status);
      res.json({ success: true, expense: updated });
    } catch (err: any) {
      handleError(res, err, 'Chyba při aktualizaci výdaje.');
    }
  }

  public static async createAgreement(req: AuthenticatedRequest, res: Response) {
    try {
      const { spaceId, title, content } = req.body || {};
      if (!spaceId || !title || !content) {
        return res.status(400).json({ success: false, message: 'Chybí povinná pole pro dohodu.' });
      }
      const agreement = await CoParentService.createAgreement(spaceId, req.user!.id, { title, content });
      res.status(201).json({ success: true, agreement });
    } catch (err: any) {
      handleError(res, err, 'Chyba při vytváření dohody.');
    }
  }

  public static async reviseAgreement(req: AuthenticatedRequest, res: Response) {
    try {
      const { title, content } = req.body || {};
      if (!content) return res.status(400).json({ success: false, message: 'Chybí obsah revize dohody.' });
      const agreement = await CoParentService.reviseAgreement(req.params.id, req.user!.id, { title, content });
      res.status(201).json({ success: true, agreement });
    } catch (err: any) {
      handleError(res, err, 'Chyba při revizi dohody.');
    }
  }

  public static async createInvite(req: AuthenticatedRequest, res: Response) {
    try {
      let { spaceId, email, role } = req.body || {};
      if (!email) {
        return res.status(400).json({ success: false, message: 'Chybí e-mail pro pozvání.' });
      }
      if (!spaceId) {
        const space: any = await CoParentService.getOrCreateSpace(req.user! as any);
        spaceId = space.id;
      }
      const invite: any = await CoParentService.createInvite(spaceId, req.user!.id, email, role || 'PARENT');
      // emailSent pravdivě říká, jestli e-mail s kódem odešel (bez SMTP
      // false) — UI podle toho volí text, kód ukazuje vždy jako zálohu.
      res.status(201).json({
        success: true, code: invite.code, invite,
        emailSent: invite.emailSent === true,
        ...(invite.emailSkipped ? { emailSkipped: invite.emailSkipped } : {}),
      });
    } catch (err: any) {
      handleError(res, err, 'Chyba při vytváření pozvánky.');
    }
  }

  public static async acceptInvite(req: AuthenticatedRequest, res: Response) {
    try {
      const { code } = req.body || {};
      if (!code) {
        return res.status(400).json({ success: false, message: 'Chybí kód pozvánky.' });
      }
      // Roli určuje pozvánka, ne klient — případné `role` v těle ignorujeme.
      const result = await CoParentService.acceptInvite(code, req.user! as any);
      res.json(result);
    } catch (err: any) {
      handleError(res, err, 'Chyba při přijímání pozvánky.');
    }
  }

  public static async getMembers(req: AuthenticatedRequest, res: Response) {
    try {
      const spaceId = req.query.spaceId as string;
      if (!spaceId) {
        return res.status(400).json({ success: false, message: 'Chybí parametr spaceId.' });
      }
      const members = await CoParentService.getMembers(spaceId, req.user!.id);
      res.json({ success: true, members });
    } catch (err: any) {
      handleError(res, err, 'Chyba při načítání členů.');
    }
  }


  public static async listSpaces(req: AuthenticatedRequest, res: Response) {
    try {
      const spaces = await CoParentService.listSpaces(req.user!.id);
      res.json({ success: true, spaces });
    } catch (err: any) {
      handleError(res, err, 'Chyba při načítání prostorů.');
    }
  }

  public static async listPendingInvites(req: AuthenticatedRequest, res: Response) {
    try {
      const spaceId = req.query.spaceId as string;
      if (!spaceId) return res.status(400).json({ success: false, message: 'Chybí parametr spaceId.' });
      const invites = await CoParentSharingService.listPendingInvites(spaceId, req.user!.id);
      res.json({ success: true, invites });
    } catch (err: any) {
      handleError(res, err, 'Chyba při načítání pozvánek.');
    }
  }

  public static async revokeInvite(req: AuthenticatedRequest, res: Response) {
    try {
      const { spaceId, inviteId } = req.body || {};
      if (!spaceId || !inviteId) return res.status(400).json({ success: false, message: 'Chybí spaceId nebo inviteId.' });
      const result = await CoParentSharingService.revokeInvite(spaceId, req.user!.id, inviteId);
      res.json({ success: true, invite: result });
    } catch (err: any) {
      handleError(res, err, 'Chyba při zneplatnění pozvánky.');
    }
  }

  public static async resendInvite(req: AuthenticatedRequest, res: Response) {
    try {
      const { spaceId, inviteId } = req.body || {};
      if (!spaceId || !inviteId) return res.status(400).json({ success: false, message: 'Chybí spaceId nebo inviteId.' });
      const invite: any = await CoParentSharingService.resendInvite(spaceId, req.user!.id, inviteId);
      res.status(201).json({
        success: true, code: invite.code, invite,
        emailSent: invite.emailSent === true,
        ...(invite.emailSkipped ? { emailSkipped: invite.emailSkipped } : {}),
      });
    } catch (err: any) {
      handleError(res, err, 'Chyba při opětovném odeslání pozvánky.');
    }
  }

  public static async removeMember(req: AuthenticatedRequest, res: Response) {
    try {
      const { spaceId, userId } = req.body || {};
      if (!spaceId || !userId) return res.status(400).json({ success: false, message: 'Chybí spaceId nebo userId.' });
      const result = await CoParentSharingService.removeMember(spaceId, req.user!.id, userId);
      res.json(result);
    } catch (err: any) {
      handleError(res, err, 'Chyba při odebírání člena.');
    }
  }

  private static async sharedCreate(
    req: AuthenticatedRequest, res: Response,
    create: (spaceId: string, userId: string, data: any) => Promise<any>,
    key: string, fallback: string,
  ) {
    try {
      const { spaceId, ...data } = req.body || {};
      if (!spaceId) return res.status(400).json({ success: false, message: 'Chybí spaceId.' });
      const created = await create(spaceId, req.user!.id, data);
      res.status(201).json({ success: true, [key]: created });
    } catch (err: any) {
      handleError(res, err, fallback);
    }
  }

  public static async addChild(req: AuthenticatedRequest, res: Response) {
    return CoParentController.sharedCreate(req, res,
      (s, u, d) => CoParentSharingService.addChild(s, u, d), 'child', 'Chyba při přidávání dítěte.');
  }

  public static async createEvent(req: AuthenticatedRequest, res: Response) {
    return CoParentController.sharedCreate(req, res,
      (s, u, d) => CoParentSharingService.createEvent(s, u, d), 'event', 'Chyba při přidávání události.');
  }

  public static async createHandover(req: AuthenticatedRequest, res: Response) {
    return CoParentController.sharedCreate(req, res,
      (s, u, d) => CoParentSharingService.createHandover(s, u, d), 'handover', 'Chyba při záznamu předání.');
  }

  public static async createItem(req: AuthenticatedRequest, res: Response) {
    return CoParentController.sharedCreate(req, res,
      (s, u, d) => CoParentSharingService.createItem(s, u, d), 'item', 'Chyba při evidenci věci.');
  }

  public static async createDailyUpdate(req: AuthenticatedRequest, res: Response) {
    return CoParentController.sharedCreate(req, res,
      (s, u, d) => CoParentSharingService.createDailyUpdate(s, u, d), 'dailyUpdate', 'Chyba při denním záznamu.');
  }

  public static async createDocument(req: AuthenticatedRequest, res: Response) {
    return CoParentController.sharedCreate(req, res,
      (s, u, d) => CoParentSharingService.createDocument(s, u, d), 'document', 'Chyba při sdílení dokumentu.');
  }

  public static async parseJudgment(req: AuthenticatedRequest, res: Response) {
    try {
      const { text } = req.body || {};
      const file = req.file;

      if (!text && !file) {
        return res.status(400).json({
          success: false,
          code: 'EMPTY_INPUT',
          error: 'Musíte nahrát soubor rozsudku nebo vložit text.',
          message: 'Musíte nahrát soubor rozsudku nebo vložit text.',
        });
      }

      const extracted = await JudgmentParserService.parseJudgmentFile(file, text);
      res.json({ success: true, ...extracted });
    } catch (err: any) {
      console.error('[CoParentController.parseJudgment error]:', err?.message || err);
      const statusCode = err?.statusCode || 400;
      const userMessage = err?.userMessage || err?.message || 'Chyba při zpracování rozsudku.';
      const code = err?.code || 'INTERNAL_ERROR';
      res.status(statusCode).json({ success: false, code, error: userMessage, message: userMessage });
    }
  }

  public static async applyJudgmentSetup(req: AuthenticatedRequest, res: Response) {
    try {
      let { spaceId, extractedData } = req.body || {};
      if (!extractedData) {
        return res.status(400).json({ success: false, message: 'Chybí extractedData.' });
      }
      if (!spaceId) {
        const space: any = await CoParentService.getOrCreateSpace(req.user! as any);
        spaceId = space.id;
      }
      const result = await CoParentService.applyJudgmentSetup(spaceId, req.user!.id, extractedData);
      res.json({ success: true, ...result });
    } catch (err: any) {
      handleError(res, err, 'Chyba při aplikaci rozsudku do CoParent Hubu.');
    }
  }
}
