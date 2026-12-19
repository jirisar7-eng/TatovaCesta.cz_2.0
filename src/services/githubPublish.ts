import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { User } from '../types';
import { AuditService } from './auditService';
import { gitAuthEnv, redactGithubSecret } from './githubPublisherConfig';
import { roleAtLeast } from '../config/rbac';

const execFileAsync = promisify(execFile);

export interface CommitData {
  sha: string;
  changedFiles: string[];
}

export interface VerificationResult {
  repository: string;
  branch: string;
  remoteHeadSha: string | null;
  implementationCommits: CommitData[];
  auditCommits: CommitData[];
  verifiedFiles: string[];
  verificationStatus: 'VERIFIED' | 'FAILED' | 'NOT VERIFIED';
  verifiedAt: string;
  verificationMethod: string;
  reason?: string;
}

export interface GitFileChange {
  status: string; // e.g. "M", "A", "D", "??"
  statusDescription: string;
  file: string;
  isSecretRisk: boolean;
}

export interface GitStatusResult {
  repository: string;
  branch: string;
  hasToken: boolean;
  clean: boolean;
  fileCount: number;
  files: GitFileChange[];
  secretRiskDetected: boolean;
  forbiddenFiles: string[];
  currentBranch: string;
  lastCommit?: string;
  workTreeAvailable: boolean;
  workTreeProblem?: string;
}

export interface PublishResult {
  success: boolean;
  commitMessage: string;
  changedFilesCount: number;
  timestamp: string;
  auditId?: string;
  message: string;
  verificationResult?: VerificationResult;
}

const FORBIDDEN_SECRET_PATTERNS = [
  /^\.env$/i,
  /^\.env\.(?!example$)[a-z0-9_.-]+$/i, // Matches .env.local, .env.production, etc. but allows .env.example
  /^secrets(\/|$)/i,
  /.*\.pem$/i,
  /.*\.key$/i,
  /.*id_rsa/i,
  /^logs\/.*\.log$/i,
];

function isForbiddenFile(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/').trim();
  return FORBIDDEN_SECRET_PATTERNS.some((pattern) => pattern.test(normalized));
}

function describeGitStatus(code: string): string {
  const trimmed = code.trim();
  if (trimmed === 'M') return 'Změněno (Modified)';
  if (trimmed === 'A') return 'Přidáno (Added)';
  if (trimmed === 'D') return 'Smazáno (Deleted)';
  if (trimmed === 'R') return 'Přejmenováno (Renamed)';
  if (trimmed === 'C') return 'Zkopírováno (Copied)';
  if (trimmed === '??') return 'Nový nesledovaný soubor (Untracked)';
  return 'Změněno';
}

import { GithubPublisherService } from './githubPublisherService';

export async function publishToGithubImpl(
  user: User,
  commitMessage: string,
  ipAddress: string = '127.0.0.1'
): Promise<PublishResult> {
  const workDir = GithubPublisherService.resolveWorkDir();

  // 1. RBAC Security check
  if (!user || !roleAtLeast(user.role, 'ADMIN')) {
    await AuditService.recordLog(
      'GITHUB_PUSH_DENIED',
      'SYSTEM',
      `Neoprávněný pokus o GitHub Push uživatelem ${user?.email || 'Neznámý'} s rolí ${user?.role || 'Neznámá'}.`,
      user,
      ipAddress
    );
    throw new Error('PŘÍSTUP ODEPŘEN: Pouze administrátoři mohou publikovat na GitHub.');
  }

  // 2. Validate commit message
  const cleanMsg = (commitMessage || '').trim();
  if (!cleanMsg) {
    throw new Error('Zadejte prosím zprávu k commitu (Commit Message).');
  }
  if (cleanMsg.length > 500) {
    throw new Error('Zpráva k commitu je příliš dlouhá (maximálně 500 znaků).');
  }

  // 3. Check GITHUB_TOKEN
  const token = GithubPublisherService.getToken();
  if (!token) {
    await AuditService.recordLog(
      'GITHUB_PUSH_FAILED',
      'SYSTEM',
      `Pokus o GitHub push selhal: GITHUB_TOKEN není nakonfigurován v prostředí serveru.`,
      user,
      ipAddress
    );
    throw new Error('GITHUB_TOKEN není nastaven v prostředí serveru. Nastavte proměnnou GITHUB_TOKEN.');
  }

  const repo = GithubPublisherService.getRepo();
  const branch = GithubPublisherService.getBranch();

  // 4. Check status & secret risks
  const statusResult = await GithubPublisherService.getStatus();

  if (statusResult.secretRiskDetected) {
    const forbiddenList = statusResult.forbiddenFiles.join(', ');
    await AuditService.recordLog(
      'GITHUB_PUSH_BLOCKED_SECURITY',
      'SYSTEM',
      `PUSH ZASTAVEN! Riziko úniku tajných údajů. Detekovány zakázané soubory: ${forbiddenList}`,
      user,
      ipAddress
    );
    throw new Error(
      `BEZPEČNOSTNÍ ZASTAVENÍ PUSH: V pracovním stromu byly detekovány soubory s citlivými údaji (${forbiddenList}). Odstraňte tyto soubory nebo je přidejte do .gitignore.`
    );
  }

  if (!statusResult.workTreeAvailable) {
    throw new Error(statusResult.workTreeProblem || 'Pracovní adresář není git checkout projektu.');
  }

  if (statusResult.clean) {
    throw new Error('Pracovní adresář je čistý (žádné neuložené změny k publikování).');
  }

  try {
    // Step A: Stage all safe files
    await execFileAsync('git', ['add', '-A'], { cwd: workDir });

    // Step B: Create commit with safe parameter array
    await execFileAsync('git', ['commit', '-m', cleanMsg], { cwd: workDir });

    const remoteUrl = `https://github.com/${repo}.git`;
    const gitEnv = gitAuthEnv(token);

    // Step C: Fetch remote to check divergence
    try {
      await execFileAsync('git', ['fetch', remoteUrl, branch], { cwd: workDir, env: gitEnv });
      const { stdout: revCount } = await execFileAsync(
        'git',
        ['rev-list', '--left-right', '--count', `HEAD...FETCH_HEAD`],
        { cwd: workDir }
      );
      const parts = revCount.trim().split(/\s+/);
      const behindCount = parseInt(parts[1] || '0', 10);

      if (behindCount > 0) {
        throw new Error(
          'GitHub obsahuje změny, které lokální verze nemá. Použijte Force Push, pokud chcete vzdálený repository přepsat aktuálním lokálním stavem.'
        );
      }
    } catch (fetchErr: any) {
      if (fetchErr.message && fetchErr.message.includes('GitHub obsahuje změny')) {
        throw fetchErr;
      }
      // If fetch fails (e.g. initial empty remote repo), proceed to push attempt
    }

    const { stdout: localShaOut } = await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: workDir });
    const localSha = localShaOut.trim();

    // Step D: Push to GitHub using server-side auth URL in command argument
    await execFileAsync('git', ['push', remoteUrl, `HEAD:${branch}`], { cwd: workDir, env: gitEnv });

    // Run mandatory post-push verification gate
    const filesToVerify = statusResult.files.map(f => f.file);
    const verificationResult = await GithubPublisherService.verifyRemoteCommitViaApi(
      repo,
      branch,
      localSha,
      filesToVerify,
      token,
      false
    );

    if (verificationResult.verificationStatus !== 'VERIFIED') {
      throw new Error(`PO-PUSH VERIFIKACE SELHALA: ${verificationResult.reason}`);
    }

    const timestamp = new Date().toISOString();
    const changedCount = statusResult.fileCount;

    // Step E: Audit log success (NEVER including the token)
    const auditLog = await AuditService.recordLog(
      'GITHUB_PUSH_SUCCESS',
      'SYSTEM',
      `Úspěšný GitHub Push do ${repo}:${branch}. Commit: "${cleanMsg}". Počet změněných souborů: ${changedCount}. WorkDir: ${workDir}`,
      user,
      ipAddress
    );

    return {
      success: true,
      commitMessage: cleanMsg,
      changedFilesCount: changedCount,
      timestamp,
      auditId: auditLog.id,
      message: `Projekt byl úspěšně publikován na GitHub (repo: ${repo}, branch: ${branch}).`,
      verificationResult
    };
  } catch (err: any) {
    const rawError = err.stderr || err.stdout || err.message || 'Neznámá chyba při spouštění Git příkazů.';
    const safeErrorMsg = redactGithubSecret(rawError, token);

    console.error('[GithubPublisherService] Push failed:', safeErrorMsg);

    let userFacingError = safeErrorMsg;
    if (
      safeErrorMsg.includes('rejected') ||
      safeErrorMsg.includes('fetch first') ||
      safeErrorMsg.includes('non-fast-forward') ||
      safeErrorMsg.includes('behind') ||
      safeErrorMsg.includes('GitHub obsahuje změny')
    ) {
      userFacingError =
        'GitHub obsahuje změny, které lokální verze nemá. Použijte Force Push, pokud chcete vzdálený repository přepsat aktuálním lokálním stavem.';
    }

    // Audit failure log (safe message)
    await AuditService.recordLog(
      'GITHUB_PUSH_FAILED',
      'SYSTEM',
      `Pokus o GitHub Push selhal: ${userFacingError.substring(0, 300)}`,
      user,
      ipAddress
    );

    throw new Error(userFacingError);
  }
}


export async function forcePushToGithubImpl(
  user: User,
  commitMessage: string,
  ipAddress: string = '127.0.0.1'
): Promise<PublishResult> {
  const workDir = GithubPublisherService.resolveWorkDir();

  // 1. RBAC & Permission check
  if (!user || !roleAtLeast(user.role, 'ADMIN')) {
    await AuditService.recordLog(
      'GITHUB_FORCE_PUSH_DENIED',
      'SYSTEM',
      `Neoprávněný pokus o FORCE PUSH uživatelem ${user?.email || 'Neznámý'} s rolí ${user?.role || 'Neznámá'}.`,
      user,
      ipAddress
    );
    throw new Error('PŘÍSTUP ODEPŘEN: Pouze administrátoři mohou provést FORCE PUSH.');
  }

  const repo = GithubPublisherService.getRepo();
  const branch = GithubPublisherService.getBranch();

  // Enforce fixed repo and branch restrictions for DEV3
  if (branch !== 'main') {
    throw new Error(`FORCE PUSH je povolen výhradně pro cílovou větev 'main'. Zadaná větev: '${branch}'.`);
  }

  if (repo !== GithubPublisherService.getConfig().repository) {
    throw new Error('FORCE PUSH je povolen výhradně pro nastavený cílový repozitář.');
  }

  const token = GithubPublisherService.getToken();
  if (!token) {
    await AuditService.recordLog(
      'GITHUB_FORCE_PUSH_FAILED',
      'SYSTEM',
      `Pokus o FORCE PUSH selhal: GITHUB_TOKEN není nakonfigurován v prostředí serveru.`,
      user,
      ipAddress
    );
    throw new Error('GITHUB_TOKEN není nastaven v prostředí serveru.');
  }

  // 2. Security check on working directory & tracked files
  const statusResult = await GithubPublisherService.getStatus();

  if (statusResult.secretRiskDetected) {
    const forbiddenList = statusResult.forbiddenFiles.join(', ');
    await AuditService.recordLog(
      'GITHUB_FORCE_PUSH_BLOCKED_SECURITY',
      'SYSTEM',
      `FORCE PUSH ZASTAVEN! Riziko úniku tajných údajů v pracovním stromu: ${forbiddenList}`,
      user,
      ipAddress
    );
    throw new Error(
      `BEZPEČNOSTNÍ ZASTAVENÍ FORCE PUSH: Detekovány zakázané soubory s citlivými údaji (${forbiddenList}). Odstraňte je nebo přidejte do .gitignore.`
    );
  }

  if (!statusResult.workTreeAvailable) {
    throw new Error(statusResult.workTreeProblem || 'Pracovní adresář není git checkout projektu.');
  }

  // Additional security check: verify Git index (tracked files) for secret files or token exposure
  try {
    const { stdout: trackedFiles } = await execFileAsync('git', ['ls-files'], { cwd: workDir });
    const trackedList = trackedFiles.split('\n').map((f) => f.trim()).filter(Boolean);
    const trackedForbidden = trackedList.filter((f) => isForbiddenFile(f));
    if (trackedForbidden.length > 0) {
      throw new Error(`V Git indexu jsou již sledovány zakázané soubory s citlivými daty: ${trackedForbidden.join(', ')}`);
    }
  } catch (err: any) {
    if (err.message && err.message.includes('Git indexu')) throw err;
    // non-fatal if ls-files has issue
  }

  const cleanMsg = (commitMessage || '').trim();
  const remoteUrl = `https://github.com/${repo}.git`;
    const gitEnv = gitAuthEnv(token);

  try {
    // Step A: Fetch current remote state first
    try {
      await execFileAsync('git', ['fetch', remoteUrl, branch], { cwd: workDir, env: gitEnv });
    } catch (fetchErr) {
      // Non-fatal if remote repo is fresh
    }

    // Step B: Stage and commit local changes if any exist
    if (!statusResult.clean) {
      if (!cleanMsg) {
        throw new Error('Zadejte prosím zprávu k commitu (Commit Message) pro neuložené změny.');
      }
      await execFileAsync('git', ['add', '-A'], { cwd: workDir });
      await execFileAsync('git', ['commit', '-m', cleanMsg], { cwd: workDir });
    }

    const { stdout: localShaOut } = await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: workDir });
    const localSha = localShaOut.trim();

    // Step C: Execute git push --force origin HEAD:main
    await execFileAsync('git', ['push', '--force', remoteUrl, `HEAD:${branch}`], { cwd: workDir, env: gitEnv });

    // Run mandatory post-push verification gate
    const filesToVerify = statusResult.files.map(f => f.file);
    const verificationResult = await GithubPublisherService.verifyRemoteCommitViaApi(
      repo,
      branch,
      localSha,
      filesToVerify,
      token,
      false
    );

    if (verificationResult.verificationStatus !== 'VERIFIED') {
      throw new Error(`PO-PUSH VERIFIKACE SELHALA: ${verificationResult.reason}`);
    }

    const timestamp = new Date().toISOString();
    const changedCount = statusResult.fileCount;

    // Step D: Audit log success (NEVER log the token)
    const auditLog = await AuditService.recordLog(
      'GITHUB_FORCE_PUSH_SUCCESS',
      'SYSTEM',
      `Úspěšný FORCE PUSH (--force) do ${repo}:${branch}. Commit: "${cleanMsg || statusResult.lastCommit || 'FORCE PUSH'}". Počet změněných souborů: ${changedCount}. WorkDir: ${workDir}`,
      user,
      ipAddress
    );

    return {
      success: true,
      commitMessage: cleanMsg || statusResult.lastCommit || 'FORCE PUSH',
      changedFilesCount: changedCount,
      timestamp,
      auditId: auditLog.id,
      message: `FORCE PUSH byl úspěšně proveden na repozitář ${repo}:${branch} pomocí --force.`,
      verificationResult
    };
  } catch (err: any) {
    const rawError = err.stderr || err.stdout || err.message || 'Neznámá chyba při spouštění FORCE PUSH.';
    const safeErrorMsg = redactGithubSecret(rawError, token);

    console.error('[GithubPublisherService] Force push failed:', safeErrorMsg);

    await AuditService.recordLog(
      'GITHUB_FORCE_PUSH_FAILED',
      'SYSTEM',
      `Pokus o FORCE PUSH selhal: ${safeErrorMsg.substring(0, 300)}`,
      user,
      ipAddress
    );

    throw new Error(`Chyba při spouštění FORCE PUSH na GitHub: ${safeErrorMsg}`);
  }
}

