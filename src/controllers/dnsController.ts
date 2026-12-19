import { Response } from 'express';
import { getDnsRecords, addDnsRecord, deleteDnsRecord } from '../services/vercelDnsService';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

const ALLOWED_RECORD_TYPES = ['A', 'AAAA', 'CNAME', 'TXT', 'MX'];

function dnsAccess(): { token: string; domain: string } | null {
  const token = process.env.VERCEL_API_TOKEN;
  const domain = process.env.VERCEL_DOMAIN || 'tatovacesta.cz';
  if (!token || !domain) return null;
  return { token, domain };
}

export const getDns = async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await getDnsRecords();
    if (result.error) {
      // Chyba se nesmí tvářit jako prázdný seznam: 503 = nenastaveno, 502 = poskytovatel.
      return res.status(result.configured ? 502 : 503).json(result);
    }
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[DNS Controller] Načtení záznamů selhalo:', err?.message);
    return res.status(502).json({
      records: [],
      configured: true,
      error: 'DNS záznamy se nepodařilo načíst. Zkuste to prosím později.',
    });
  }
};

export const addDns = async (req: AuthenticatedRequest, res: Response) => {
  const access = dnsAccess();
  if (!access) {
    return res.status(503).json({ error: 'Správa DNS není na serveru nastavená.' });
  }
  const { name, type, value, ttl } = req.body || {};
  if (!name || !value || !ALLOWED_RECORD_TYPES.includes(type)) {
    return res.status(400).json({ error: 'Vyplňte název, platný typ a hodnotu DNS záznamu.' });
  }
  try {
    const data = await addDnsRecord(access.domain, access.token, { name, type, value, ttl });
    return res.json(data);
  } catch (err: any) {
    console.error('[DNS Controller] Přidání záznamu selhalo:', err?.message);
    return res.status(502).json({ error: err?.message || 'DNS záznam se nepodařilo přidat. Zkontrolujte hodnoty a zkuste to prosím znovu.' });
  }
};

export const deleteDns = async (req: AuthenticatedRequest, res: Response) => {
  const access = dnsAccess();
  if (!access) {
    return res.status(503).json({ error: 'Správa DNS není na serveru nastavená.' });
  }
  try {
    const { recordId } = req.params;
    const data = await deleteDnsRecord(access.domain, access.token, recordId);
    return res.json(data);
  } catch (err: any) {
    console.error('[DNS Controller] Smazání záznamu selhalo:', err?.message);
    return res.status(502).json({ error: err?.message || 'DNS záznam se nepodařilo smazat. Zkuste to prosím znovu.' });
  }
};
