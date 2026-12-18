import { AuditFinding, AuditRecord } from './types';

/**
 * Canonical identity of a finding across historical audit documents.
 * Codes alone are NOT unique (P0-01 is recycled by unrelated audits),
 * so identity is code + normalized title. Derived codes carry no
 * identity, title alone decides.
 */
export function findingKey(f: AuditFinding): string {
  const title = f.title
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const code = f.code && !f.isDerivedCode ? f.code.toUpperCase().trim() : '';
  return `${code}|${title}`;
}

const validDate = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : '');

export interface DedupedFindings {
  /** Latest occurrence of each distinct finding. */
  current: AuditFinding[];
  /** Distinct findings whose latest state is open. */
  open: AuditFinding[];
  /** Distinct findings whose latest state is resolved/accepted. */
  historical: AuditFinding[];
  /** Raw occurrences across all documents (incl. duplicates). */
  totalOccurrences: number;
  /** Occurrences superseded by a newer mention of the same finding. */
  duplicateOccurrences: number;
}

/**
 * Deduplicate findings across the whole audit archive: the newest
 * mention of a finding wins, older mentions are history, not
 * additional open findings. Identical documents (same sourceSha)
 * count once.
 */
export function dedupeFindings(records: AuditRecord[]): DedupedFindings {
  const seenDocs = new Set<string>();
  const latest = new Map<string, { finding: AuditFinding; date: string }>();
  let totalOccurrences = 0;

  const ordered = [...records].sort(
    (a, b) => validDate(a.date).localeCompare(validDate(b.date)) || a.filename.localeCompare(b.filename),
  );
  for (const rec of ordered) {
    if (rec.sourceSha && seenDocs.has(rec.sourceSha)) continue;
    if (rec.sourceSha) seenDocs.add(rec.sourceSha);
    const date = validDate(rec.date);
    const inDoc = new Set<string>();
    for (const f of rec.findings) {
      const key = findingKey(f);
      if (inDoc.has(key)) continue;
      inDoc.add(key);
      totalOccurrences++;
      const prev = latest.get(key);
      if (!prev || date >= prev.date) latest.set(key, { finding: f, date });
    }
  }

  const current = [...latest.values()].map(v => v.finding);
  const open = current.filter(f => f.status === 'OPEN' || f.status === 'IN_PROGRESS');
  const historical = current.filter(f => !open.includes(f));
  return {
    current,
    open,
    historical,
    totalOccurrences,
    duplicateOccurrences: totalOccurrences - current.length,
  };
}
