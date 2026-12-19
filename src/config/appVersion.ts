// Jednotný zdroj verze pro health/version endpointy a heartbeat
// do Synthesis Control. Hodnota musí odpovídat package.json
// (hlídá tests/synthesis-control-napojeni.test.ts); nasazení ji
// smí přepsat přes RELEASE_VERSION, neplatná hodnota se ignoruje.
export const PROJECT_SLUG = 'tata-ma-pravo';
export const APP_VERSION = '2.0.2';

// Stejný tvar verze, jaký přijímá Synthesis Control 1.20.22
// (APP_VERSION_RE v jeho serveru) — heartbeat s jiným tvarem
// by Control tiše zahodil jako version: null.
export const APP_VERSION_RE = /^[0-9A-Za-z][0-9A-Za-z.+\-_]{0,31}$/;

export function getAppVersion(
  env: NodeJS.ProcessEnv = process.env,
  metadataVersion?: unknown,
): string {
  const fromEnv = env.RELEASE_VERSION?.trim();
  if (fromEnv && APP_VERSION_RE.test(fromEnv)) return fromEnv;
  if (typeof metadataVersion === 'string' && APP_VERSION_RE.test(metadataVersion.trim())) {
    return metadataVersion.trim();
  }
  return APP_VERSION;
}
