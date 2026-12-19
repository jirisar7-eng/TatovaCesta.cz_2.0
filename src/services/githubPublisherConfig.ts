// Konfigurace a diagnostika GitHub Publisheru.
// Tajemství (token) se sem nikdy nevypisuje: ven jde jen příznak, zda je
// nastavené. Hodnota patří výhradně do serverového prostředí (.env na
// serveru), nikdy do kódu, Gitu ani prohlížeče.

export const DEFAULT_GITHUB_REPOSITORY = 'jirisar7-eng/TatovaCesta.cz_2.0';
export const DEFAULT_GITHUB_BRANCH = 'main';

export interface GithubPublisherConfig {
  repository: string;
  branch: string;
  repositorySource: 'env' | 'default';
  branchSource: 'env' | 'default';
  tokenConfigured: boolean;
  workDir: string | null;
  valid: boolean;
  problems: string[];
}

const REPOSITORY_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export function isValidBranchName(branch: string): boolean {
  return (
    branch.length > 0 &&
    branch.length <= 200 &&
    !branch.startsWith('-') &&
    !branch.startsWith('/') &&
    !branch.endsWith('/') &&
    !branch.includes('..') &&
    !/[\s~^:?*[\\;&|$`'\"<>(){}!]/.test(branch)
  );
}

export function resolveGithubPublisherConfig(
  env: NodeJS.ProcessEnv = process.env,
): GithubPublisherConfig {
  const envRepository = (env.GITHUB_REPOSITORY || '').trim();
  const envBranch = (env.GITHUB_BRANCH || '').trim();
  const repository = envRepository || DEFAULT_GITHUB_REPOSITORY;
  const branch = envBranch || DEFAULT_GITHUB_BRANCH;
  const problems: string[] = [];
  if (!REPOSITORY_PATTERN.test(repository)) {
    problems.push('Cílový repozitář nemá tvar vlastník/název.');
  }
  if (!isValidBranchName(branch)) {
    problems.push('Cílová větev nemá platný název.');
  }
  return {
    repository,
    branch,
    repositorySource: envRepository ? 'env' : 'default',
    branchSource: envBranch ? 'env' : 'default',
    tokenConfigured: Boolean((env.GITHUB_TOKEN || '').trim()),
    workDir: (env.GITHUB_WORKDIR || '').trim() || null,
    valid: problems.length === 0,
    problems,
  };
}

export type GithubDiagnosticCategory =
  | 'ok'
  | 'not_configured'
  | 'invalid_config'
  | 'token_invalid'
  | 'token_forbidden'
  | 'repository_not_found'
  | 'network'
  | 'timeout'
  | 'worktree_unavailable';

export interface GithubDiagnostic {
  category: GithubDiagnosticCategory;
  hint: string;
  authenticated: boolean;
  repositoryAccessible: boolean;
}

export interface GithubDiagnosticInput {
  config: GithubPublisherConfig;
  /** HTTP kód GET /user, null když se nevolalo / síť selhala. */
  userStatus: number | null;
  /** HTTP kód GET /repos/{repo}, null když se nevolalo / síť selhala. */
  repositoryStatus: number | null;
  networkError?: 'timeout' | 'network' | null;
  workTreeAvailable: boolean;
}

export function diagnoseGithubPublisher(input: GithubDiagnosticInput): GithubDiagnostic {
  const { config } = input;
  const base = { authenticated: false, repositoryAccessible: false };
  if (!config.valid) {
    return {
      ...base,
      category: 'invalid_config',
      hint: `Nastavení cíle není platné: ${config.problems.join(' ')} Opravte GITHUB_REPOSITORY / GITHUB_BRANCH v serverovém prostředí.`,
    };
  }
  if (!config.tokenConfigured) {
    return {
      ...base,
      category: 'not_configured',
      hint: 'Přístup ke GitHubu není na serveru nastavený. Vytvořte fine-grained token jen pro tento repozitář (Contents: Read and write) a uložte ho jako GITHUB_TOKEN pouze do serverového prostředí (.env na serveru), nikdy do kódu ani Gitu.',
    };
  }
  if (input.networkError === 'timeout') {
    return { ...base, category: 'timeout', hint: 'GitHub API neodpovědělo včas. Zkuste kontrolu znovu; pokud trvá, ověřte odchozí spojení serveru.' };
  }
  if (input.networkError === 'network' || input.userStatus === null) {
    return { ...base, category: 'network', hint: 'Spojení s GitHub API selhalo. Ověřte odchozí spojení serveru a zkuste kontrolu znovu.' };
  }
  if (input.userStatus === 401) {
    return { ...base, category: 'token_invalid', hint: 'GitHub token odmítl (401): je neplatný, expirovaný nebo odvolaný. Vygenerujte nový fine-grained token jen pro tento repozitář a nahraďte ho v serverovém prostředí.' };
  }
  if (input.userStatus === 403) {
    return { ...base, category: 'token_forbidden', hint: 'GitHub přístup zakázal (403): tokenu chybí oprávnění, nebo narazil na limit. Ověřte oprávnění tokenu pro tento repozitář.' };
  }
  if (input.userStatus !== 200) {
    return { ...base, category: 'network', hint: `GitHub API vrátilo neočekávaný kód ${input.userStatus}. Zkuste kontrolu znovu.` };
  }
  if (input.repositoryStatus === 404) {
    return {
      authenticated: true,
      repositoryAccessible: false,
      category: 'repository_not_found',
      hint: `Token je platný, ale repozitář ${config.repository} s ním není vidět (404). Fine-grained token musí být vydaný právě pro tento repozitář, případně opravte GITHUB_REPOSITORY.`,
    };
  }
  if (input.repositoryStatus === 403) {
    return {
      authenticated: true,
      repositoryAccessible: false,
      category: 'token_forbidden',
      hint: `Token je platný, ale k repozitáři ${config.repository} nemá přístup (403). Doplňte tokenu oprávnění Contents: Read and write pro tento repozitář.`,
    };
  }
  if (input.repositoryStatus !== 200) {
    return {
      authenticated: true,
      repositoryAccessible: false,
      category: 'network',
      hint: `Ověření repozitáře vrátilo neočekávaný kód ${input.repositoryStatus ?? 'bez odpovědi'}. Zkuste kontrolu znovu.`,
    };
  }
  if (!input.workTreeAvailable) {
    return {
      authenticated: true,
      repositoryAccessible: true,
      category: 'worktree_unavailable',
      hint: 'Přístup ke GitHubu funguje, ale na serveru není připojený pracovní adresář s git checkoutem projektu, takže není co publikovat. Nastavte GITHUB_WORKDIR na připojený checkout; aplikace sama žádný repozitář nezakládá.',
    };
  }
  return {
    authenticated: true,
    repositoryAccessible: true,
    category: 'ok',
    hint: 'Přístup ke GitHubu i pracovní adresář jsou v pořádku.',
  };
}

/**
 * Prostředí pro git příkazy s autentizací přes extraheader.
 * Token tak není v URL ani v argumentech procesu (nevidí ho `ps`),
 * a nikdy se neukládá do .git/config.
 */
export function gitAuthEnv(token: string): NodeJS.ProcessEnv {
  const basic = Buffer.from(`x-access-token:${token}`).toString('base64');
  return {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
    GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${basic}`,
  };
}

export function redactGithubSecret(input: string, token?: string): string {
  if (!input) return '';
  let result = input;
  if (token && token.trim().length > 0) {
    result = result.split(token.trim()).join('***GITHUB_TOKEN_REDACTED***');
  }
  result = result.replace(/https:\/\/[^@\s]+@github\.com/gi, 'https://***REDACTED***@github.com');
  result = result.replace(/AUTHORIZATION:\s*basic\s+[A-Za-z0-9+/=]+/gi, 'AUTHORIZATION: basic ***REDACTED***');
  return result;
}
