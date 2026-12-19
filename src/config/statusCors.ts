// Veřejné stavové endpointy (/api/health, /api/version) smí
// z prohlížeče načíst jen status a Control ekosystému Synthesis.
// Žádné cookies ani přihlašovací údaje se nepovolují; ostatní
// endpointy portálu CORS nedostávají.
export const STATUS_CORS_ORIGINS = [
  'https://status.tatovacesta.cz',
  'https://control.tatovacesta.cz',
] as const;

export function applyStatusCors(
  req: { headers: Record<string, string | string[] | undefined> },
  res: { setHeader: (name: string, value: string) => void },
): boolean {
  const origin = req.headers.origin;
  if (typeof origin !== 'string' || !(STATUS_CORS_ORIGINS as readonly string[]).includes(origin)) {
    return false;
  }
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Vary', 'Origin');
  return true;
}
