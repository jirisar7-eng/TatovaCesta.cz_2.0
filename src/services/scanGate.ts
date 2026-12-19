// Antivir fail-closed (Audit 01, 5. kolo): soubor je stazitelny jen po
// skutecnem skenu se stavem CLEAN. NOT_SCANNED/PENDING/INFECTED/REJECTED
// i chybejici stav znamenaji zadnou download cestu v odpovedi API.
export function isDownloadable(scanStatus: unknown): boolean {
  return scanStatus === 'CLEAN';
}

export function redactDocumentDownload<T extends Record<string, any>>(doc: T): T {
  if (!doc || isDownloadable(doc.scanStatus)) return doc;
  return { ...doc, fileUrl: '', s3Bucket: '', s3ObjectKey: '', downloadBlocked: true };
}

export function redactCaseDownloads<T extends Record<string, any>>(caseObj: T): T {
  if (!caseObj) return caseObj;
  const documents = Array.isArray(caseObj.documents)
    ? caseObj.documents.map((d: any) => redactDocumentDownload(d))
    : caseObj.documents;
  const evidence = Array.isArray(caseObj.evidence)
    ? caseObj.evidence.map((e: any) => (e?.document ? { ...e, document: redactDocumentDownload(e.document) } : e))
    : caseObj.evidence;
  return { ...caseObj, documents, evidence };
}
