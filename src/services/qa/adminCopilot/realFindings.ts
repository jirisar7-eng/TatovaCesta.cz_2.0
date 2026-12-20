import { isPrismaAvailable, prisma } from '../../../db/prisma';

// Pravdivý zdroj nálezů pro Admin Copilota (Sofie): poslední skutečný
// QA běh z databáze. Žádné vymyšlené nálezy ani skóre — bez DB nebo
// bez běhu se vrací explicitní nedostupnost (NOT_VERIFIED).

export interface RealFinding {
  id: string;
  title: string;
  description: string;
  severity: string;
  source: string;
  createdAt: string | null;
}

export interface RealFindingsResult {
  available: boolean;
  reason?: string;
  runId?: string;
  runDate?: string | null;
  commitSha?: string | null;
  findings: RealFinding[];
}

const SEVERITY_WEIGHT: Record<string, number> = {
  P0: 100, CRITICAL: 100, P1: 40, HIGH: 40, P2: 10, MEDIUM: 10, P3: 2, LOW: 2,
};

export function mapQaFinding(f: any): RealFinding {
  const message = String(f?.message || '').trim();
  return {
    id: String(f?.id || ''),
    title: message.length > 120 ? `${message.slice(0, 117)}…` : (message || 'Nález bez popisu'),
    description: message,
    severity: String(f?.severity || 'P3'),
    source: String(f?.category || 'QA'),
    createdAt: f?.createdAt ? new Date(f.createdAt).toISOString() : null,
  };
}

export function calculateFindingRisk(findings: RealFinding[]) {
  const counts: Record<string, number> = {};
  let score = 0;
  for (const f of findings) {
    const key = f.severity.toUpperCase();
    counts[key] = (counts[key] || 0) + 1;
    score += SEVERITY_WEIGHT[key] ?? 1;
  }
  const top = [...findings].sort(
    (a, b) => (SEVERITY_WEIGHT[b.severity.toUpperCase()] ?? 1) - (SEVERITY_WEIGHT[a.severity.toUpperCase()] ?? 1),
  )[0] || null;
  return { score, counts, top };
}

export async function loadLatestRealFindings(limit = 50): Promise<RealFindingsResult> {
  if (!isPrismaAvailable() || !prisma) {
    return { available: false, reason: 'Databáze není dostupná, nálezy nelze ověřit (NOT_VERIFIED).', findings: [] };
  }
  try {
    // Jen dokončený běh: RUNNING má neúplné nálezy a FAILED nemusí mít
    // žádné — ani jeden nesmí vypadat jako výsledek auditu.
    const run = await (prisma as any).qARun.findFirst({
      where: { status: 'COMPLETED' },
      orderBy: { runDate: 'desc' },
      include: { findings: { orderBy: { createdAt: 'desc' }, take: limit } },
    });
    if (!run) {
      const latest = await (prisma as any).qARun.findFirst({
        orderBy: { runDate: 'desc' },
        select: { status: true },
      });
      const reason = latest
        ? `Poslední QA běh je ve stavu ${String(latest.status || 'UNKNOWN')}, žádný dokončený běh zatím není k dispozici (NOT_VERIFIED).`
        : 'Zatím neproběhl žádný QA běh, nálezy nejsou k dispozici (NOT_VERIFIED).';
      return { available: false, reason, findings: [] };
    }
    return {
      available: true,
      runId: run.id,
      runDate: run.runDate ? new Date(run.runDate).toISOString() : null,
      commitSha: /^[0-9a-f]{40}$/i.test(String(run.commitSha || '')) ? run.commitSha : null,
      findings: (run.findings || []).map(mapQaFinding),
    };
  } catch {
    return { available: false, reason: 'Nálezy se nepodařilo načíst z databáze (NOT_VERIFIED).', findings: [] };
  }
}
