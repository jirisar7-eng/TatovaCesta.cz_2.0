import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { prisma } from '../db/prisma';
import fs from 'fs';
import path from 'path';
import { publicWriteRateLimiter } from './sharedServerHelpers';

const router = Router();

/**
 * POST /api/system/support-interest
 * Endpoint pro přijetí formuláře podpory a zájmu o členství
 */
router.post('/support-interest', publicWriteRateLimiter as any, async (req: Request, res: Response) => {
  try {
    const { name, email, phone, interestType, amountOrNote } = req.body || {};

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanName || cleanName.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254) {
      return res.status(400).json({ error: 'Jméno a platný e-mail jsou povinné údaje.' });
    }
    const cleanPhone = typeof phone === 'string' ? phone.trim().slice(0, 32) : undefined;
    const cleanInterest = typeof interestType === 'string' ? interestType.trim().slice(0, 100) : undefined;
    const cleanNote = typeof amountOrNote === 'string' ? amountOrNote.trim().slice(0, 2000) : undefined;
    
    if (prisma) {
      await (prisma as any).formSubmission.create({
        data: {
          formId: 'SUPPORT_INTEREST',
          formName: 'Podpora a členství ve spolku',
          dataJson: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            interestType: cleanInterest,
            amountOrNote: cleanNote
          })
        }
      });
    } else {
      return res.status(503).json({ error: 'Formulář se teď nepodařilo uložit. Zkuste to prosím později, nebo nám napište e-mail.' });
    }
    
    res.json({ success: true, message: 'Děkujeme za Váš zájem. Zájem byl uložen; odpověď ani lhůtu odpovědi nemůžeme zaručit.' });
  } catch (error: any) {
    console.error('[Support Interest] Chyba:', error);
    res.status(500).json({ error: 'Chyba při zpracování požadavku.' });
  }
});

/**
 * POST /api/system/contact-message
 * Kontaktní formulář z /kontakt. Úspěch jen po skutečném uložení do DB.
 */
router.post('/contact-message', publicWriteRateLimiter as any, async (req: Request, res: Response) => {
  try {
    const { name, email, phone, subject, message } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanMessage = typeof message === 'string' ? message.trim() : '';
    if (!cleanName || cleanName.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254 || !cleanMessage || cleanMessage.length > 5000) {
      return res.status(400).json({ error: 'Jméno, platný e-mail a zpráva jsou povinné údaje.' });
    }
    if (!prisma) {
      return res.status(503).json({ error: 'Zprávu se teď nepodařilo uložit. Napište nám prosím e-mail na info@tatovacesta.cz.' });
    }
    await (prisma as any).formSubmission.create({
      data: {
        formId: 'CONTACT_MESSAGE',
        formName: 'Kontaktní formulář',
        dataJson: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          phone: typeof phone === 'string' ? phone.trim().slice(0, 32) : undefined,
          subject: typeof subject === 'string' ? subject.trim().slice(0, 200) : undefined,
          message: cleanMessage,
        }),
      },
    });
    res.json({ success: true, message: 'Zpráva byla uložena. Děkujeme; odpověď ani lhůtu odpovědi nemůžeme zaručit.' });
  } catch (error: any) {
    console.error('[Contact Message] Chyba:', error?.message || 'neznámá');
    res.status(500).json({ error: 'Chyba při zpracování požadavku.' });
  }
});

/**
 * POST /api/system/story-submission
 * Anonymizovaný příběh z /pribehy pro redakční posouzení. Úspěch jen po uložení do DB.
 */
router.post('/story-submission', publicWriteRateLimiter as any, async (req: Request, res: Response) => {
  try {
    const { title, category, childAge, duration, result, summary, takeaway, details, anonymityConsent } = req.body || {};
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanSummary = typeof summary === 'string' ? summary.trim() : '';
    const cleanTakeaway = typeof takeaway === 'string' ? takeaway.trim() : '';
    if (!cleanTitle || cleanTitle.length > 200 || !cleanSummary || cleanSummary.length > 5000 ||
        !cleanTakeaway || cleanTakeaway.length > 1000 || anonymityConsent !== true) {
      return res.status(400).json({ error: 'Název (max 200 znaků), shrnutí (max 5000 znaků), ponaučení (max 1000 znaků) a potvrzení anonymizace jsou povinné údaje.' });
    }
    const allowedCategories = ['Kojenci & Batolata', 'Křivá obvinění', 'Odcizení & PAS', 'Vzdálenost & Logistika', 'Výkon rozhodnutí'];
    const cleanCategory = allowedCategories.includes(category) ? category : 'Jiné';
    const opt = (v: any, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
    if (!prisma) {
      return res.status(503).json({ error: 'Příběh se teď nepodařilo uložit. Zkuste to prosím později, nebo nám napište e-mail na info@tatovacesta.cz.' });
    }
    await (prisma as any).formSubmission.create({
      data: {
        formId: 'STORY_SUBMISSION',
        formName: 'Anonymizovaný příběh z /pribehy',
        dataJson: JSON.stringify({
          title: cleanTitle,
          category: cleanCategory,
          childAge: opt(childAge, 100),
          duration: opt(duration, 100),
          result: opt(result, 200),
          summary: cleanSummary,
          takeaway: cleanTakeaway,
          details: opt(details, 5000),
          anonymityConsent: true,
        }),
      },
    });
    res.json({ success: true, message: 'Příběh byl uložen k redakčnímu posouzení. Děkujeme.' });
  } catch (error: any) {
    console.error('[Story Submission] Chyba:', error?.message || 'neznámá');
    res.status(500).json({ error: 'Chyba při zpracování požadavku.' });
  }
});

/**
 * POST /api/system/webhook-deploy, /api/webhook/deploy, /api/webhooks/github
 * Bezpečný Webhook endpoint pro automatické nasazení kódu z GitHubu.
 */
router.post(['/webhook-deploy', '/deploy', '/', '/github'], (req: Request, res: Response) => {
  try {
    const webhookSecret = process.env.WEBHOOK_SECRET;

    const headerSecret = (req.headers['x-webhook-secret'] || req.headers['X-Webhook-Secret']) as string | undefined;
    const hubSignature = (req.headers['x-hub-signature-256'] || req.headers['X-Hub-Signature-256']) as string | undefined;

    let isAuthenticated = false;

    if (webhookSecret && webhookSecret.trim() !== '') {
      // 1. Ověření podle přímé hlavičky X-Webhook-Secret
      if (headerSecret && headerSecret.length === webhookSecret.length &&
          crypto.timingSafeEqual(Buffer.from(headerSecret), Buffer.from(webhookSecret))) {
        isAuthenticated = true;
      }

      // 2. Ověření podle HMAC SHA256 podpisu z GitHubu v hlavičce X-Hub-Signature-256
      if (!isAuthenticated && hubSignature) {
        try {
          const payload = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
          const hmac = crypto.createHmac('sha256', webhookSecret).update(payload).digest('hex');
          const expectedSignature = `sha256=${hmac}`;

          if (
            hubSignature.length === expectedSignature.length &&
            crypto.timingSafeEqual(Buffer.from(hubSignature), Buffer.from(expectedSignature))
          ) {
            isAuthenticated = true;
          }
        } catch (err) {
          console.error('[Webhook Deploy] Chyba při ověřování HMAC podpisu:', err);
        }
      }
    }

    if (!isAuthenticated) {
      console.warn('[Webhook Deploy] Odmítnut neautorizovaný požadavek (neplatný klíč nebo podpis).');
      return res.status(401).json({
        error: '401 Unauthorized',
        message: 'Neplatný nebo chybějící autentizační klíč/podpis.',
      });
    }

    // Zpracování ping události z GitHubu
    const githubEvent = (req.headers['x-github-event'] || req.headers['X-Github-Event']) as string | undefined;
    if (githubEvent === 'ping') {
      return res.json({
        success: true,
        message: 'Webhook ping přijat v pořádku.',
      });
    }

    // Ignorovat push události do jiných větví než main
    if (req.body && req.body.ref && req.body.ref !== 'refs/heads/main') {
      return res.json({
        success: true,
        message: `Ignorována push událost pro větev ${req.body.ref}. Očekávána větev refs/heads/main.`,
      });
    }

    // 1. Zaloguj událost a zablokuj automatické DB mutace/redeploy během P0 containmentu
    console.log('[Webhook Deploy] Přijat požadavek na automatický redeploy. Automatické změny schématu a restarty jsou během P0 containmentu deaktivovány.');

    return res.status(503).json({
      success: false,
      error: '503 Service Unavailable',
      message: 'Automatický redeploy a databázové mutace přes legacy webhook jsou během P0 containmentu deaktivovány. Nasazení a migrace musí probíhat přes řízený CD/deployment pipeline.',
    });
  } catch (err: any) {
    console.error('[Webhook Deploy CATCH]:', err);
    return res.status(500).json({
      error: '500 Internal Server Error',
      message: 'Chyba při zpracování webhooku.',
    });
  }
});

export default router;
