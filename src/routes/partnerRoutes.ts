import { Router, Request, Response } from 'express';
import { prisma } from '../db/prisma';
import { dbStore } from '../services/dbStore';
import { requireAuth, requireRole, AuthenticatedRequest } from '../middleware/authMiddleware';
import { PartnerType } from '../types';

const router = Router();
const adminRouter = Router();

// Veřejné DTO partnera: jen údaje pro zobrazení, žádné interní
// příznaky ani časové údaje správy.
const toPublicPartner = (p: any) => ({
  id: p.id, name: p.name, type: p.type, description: p.description,
  logoUrl: p.logoUrl ?? null, websiteUrl: p.websiteUrl ?? null, order: p.order ?? 0,
});

/**
 * GET /api/partners
 * Veřejný seznam aktivních sponzorů seřazených podle priority (order).
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const dbPartners = await prisma.partner.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
    });
    return res.json(dbPartners.map(toPublicPartner));
  } catch (error: any) {
    console.warn('[Partners API Warning] Nelze načíst sponzory z DB, používám dbStore:', error?.message);
    const fallbackPartners = dbStore.partners
      .filter((p: any) => p.isActive)
      .sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
    return res.json(fallbackPartners.map(toPublicPartner));
  }
});

/**
 * GET /api/admin/partners
 * Administrační seznam všech sponzorů (i neaktivních).
 */
adminRouter.get('/', requireAuth as any, requireRole('ADMIN') as any, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const dbPartners = await prisma.partner.findMany({
      orderBy: { order: 'asc' },
    });
    return res.json(dbPartners);
  } catch (error: any) {
    console.error('[Partners Admin API] Načtení sponzorů z DB selhalo:', error?.message);
    return res.status(503).json({ error: 'Sponzory a partnery se nepodařilo načíst. Zkuste to prosím později.' });
  }
});

/**
 * POST /api/admin/partners
 * Vytvoření nového sponzora.
 */
adminRouter.post('/', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res: Response) => {
  const { name, description, logoUrl, websiteUrl, type, order, isActive } = req.body;

  if (!name || !description) {
    return res.status(400).json({ error: 'Název a popis sponzora jsou povinné.' });
  }

  const partnerData = {
    name,
    description,
    logoUrl: logoUrl || null,
    websiteUrl: websiteUrl || null,
    type: type || 'PARTNER',
    order: typeof order === 'number' ? order : 0,
    isActive: isActive !== undefined ? !!isActive : true,
  };

  try {
    const newPartner = await prisma.partner.create({
      // @ts-ignore
      data: partnerData,
    });

    // Synchronizace in-memory dbStore
    dbStore.partners.push({
      ...newPartner,
      createdAt: newPartner.createdAt.toISOString(),
      updatedAt: newPartner.updatedAt.toISOString(),
    });

    dbStore.logAudit('PARTNER_CREATE', 'PARTNERS_MANAGER', `Vytvořen sponzor/partner: ${name}`, req.user);
    return res.status(201).json(newPartner);
  } catch (error: any) {
    console.error('[Partners Admin API] Vytvoření sponzora v DB selhalo:', error?.message);
    return res.status(503).json({ error: 'Sponzora se nepodařilo uložit. Zkuste to prosím později.' });
  }
});

/**
 * PUT /api/admin/partners/:id
 * Aktualizace sponzora.
 */
adminRouter.put('/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { name, description, logoUrl, websiteUrl, type, order, isActive } = req.body;

  if (!name || !description) {
    return res.status(400).json({ error: 'Název a popis sponzora jsou povinné.' });
  }

  const partnerData = {
    name,
    description,
    logoUrl: logoUrl || null,
    websiteUrl: websiteUrl || null,
    type: type || 'PARTNER',
    order: typeof order === 'number' ? order : 0,
    isActive: isActive !== undefined ? !!isActive : true,
  };

  try {
    const updatedPartner = await prisma.partner.update({
      where: { id },
      // @ts-ignore
      data: partnerData,
    });

    // Synchronizace in-memory dbStore
    const idx = dbStore.partners.findIndex((p: any) => p.id === id);
    if (idx !== -1) {
      dbStore.partners[idx] = {
        ...dbStore.partners[idx],
        ...updatedPartner,
        createdAt: updatedPartner.createdAt.toISOString(),
        updatedAt: updatedPartner.updatedAt.toISOString(),
      };
    }

    dbStore.logAudit('PARTNER_UPDATE', 'PARTNERS_MANAGER', `Aktualizován sponzor/partner: ${name}`, req.user);
    return res.json(updatedPartner);
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return res.status(404).json({ error: 'Sponzor nebyl nalezen.' });
    }
    console.error('[Partners Admin API] Úprava sponzora v DB selhala:', error?.message);
    return res.status(503).json({ error: 'Změny sponzora se nepodařilo uložit. Zkuste to prosím později.' });
  }
});

/**
 * DELETE /api/admin/partners/:id
 * Smazání sponzora.
 */
adminRouter.delete('/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const deleted = await prisma.partner.delete({
      where: { id },
    });

    // Synchronizace in-memory dbStore
    dbStore.partners = dbStore.partners.filter((p: any) => p.id !== id);

    dbStore.logAudit('PARTNER_DELETE', 'PARTNERS_MANAGER', `Odstraněn sponzor/partner: ${deleted.name}`, req.user);
    return res.json({ success: true, message: 'Sponzor byl úspěšně odstraněn.' });
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return res.status(404).json({ error: 'Sponzor nebyl nalezen.' });
    }
    console.error('[Partners Admin API] Smazání sponzora z DB selhalo:', error?.message);
    return res.status(503).json({ error: 'Sponzora se nepodařilo smazat. Zkuste to prosím později.' });
  }
});

export { adminRouter as adminPartnerRoutes };
export default router;
