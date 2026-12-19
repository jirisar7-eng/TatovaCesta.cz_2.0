import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import { User } from '../types';
import { AuditService } from './auditService';
import { resolveGithubPublisherConfig, redactGithubSecret, gitAuthEnv, isValidBranchName } from './githubPublisherConfig';

export const redactToken = redactGithubSecret;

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

import { publishToGithubImpl, forcePushToGithubImpl } from './githubPublish';

export class GithubPublisherService {
  static getConfig() {
    return resolveGithubPublisherConfig();
  }

  static getRepo(): string {
    return resolveGithubPublisherConfig().repository;
  }

  static getBranch(): string {
    return resolveGithubPublisherConfig().branch;
  }

  static getToken(): string | undefined {
    const token = process.env.GITHUB_TOKEN;
    return token && token.trim().length > 0 ? token.trim() : undefined;
  }

  static resolveWorkDir(): string {
    return resolveGithubPublisherConfig().workDir || process.cwd();
  }

  static validateCopilotBranch(branchName: string): void {
    if (!branchName || !branchName.startsWith('copilot/') || !isValidBranchName(branchName) || branchName === 'copilot/') {
      throw new Error('Větev musí začínat copilot/ a mít platný název.');
    }
  }

  /**
   * Jen ověří, že pracovní adresář je existující git checkout.
   * Nikdy nic nezakládá ani nemaže: dřívější automatická oprava uměla smazat
   * .git a založit prázdný repozitář, což v kontejneru bez checkoutu
   * znamenalo publikování nesmyslu místo pravdivé chyby.
   */
  static async checkWorkTree(workDir: string = this.resolveWorkDir()): Promise<{ available: boolean; problem?: string }> {
    if (!fs.existsSync(workDir)) {
      return { available: false, problem: 'Pracovní adresář na serveru neexistuje.' };
    }
    try {
      const { stdout } = await execFileAsync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: workDir });
      if (stdout.trim() !== 'true') {
        return { available: false, problem: 'Pracovní adresář není git checkout projektu.' };
      }
      await execFileAsync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: workDir });
      return { available: true };
    } catch {
      return { available: false, problem: 'Pracovní adresář není git checkout projektu s commitem.' };
    }
  }

  private static async requireWorkTree(workDir: string): Promise<void> {
    const check = await this.checkWorkTree(workDir);
    if (!check.available) {
      throw new Error(check.problem || 'Pracovní adresář není dostupný.');
    }
  }

  static async getStatus(): Promise<GitStatusResult> {
    const workDir = this.resolveWorkDir();
    const workTree = await this.checkWorkTree(workDir);

    const repo = this.getRepo();
    const branch = this.getBranch();
    const token = this.getToken();

    let statusOutput = '';
    let currentBranch = 'main';
    let lastCommit = '';

    if (!workTree.available) {
      return {
        repository: repo,
        branch: this.getBranch(),
        hasToken: !!this.getToken(),
        clean: false,
        fileCount: 0,
        files: [],
        secretRiskDetected: false,
        forbiddenFiles: [],
        currentBranch: this.getBranch(),
        lastCommit: '',
        workTreeAvailable: false,
        workTreeProblem: workTree.problem,
      };
    }

    try {
      const { stdout } = await execFileAsync('git', ['status', '--porcelain'], { cwd: workDir });
      statusOutput = stdout;
      console.log(`[GithubPublisherService] Diagnostics - git status exit code: 0, workDir: '${workDir}'`);
    } catch (err: any) {
      const safeStderr = redactGithubSecret(err.stderr || err.message || '', token);
      console.error(`[GithubPublisherService] Diagnostics - git status error (exit code: ${err.code || 1}), workDir: '${workDir}', stderr: ${safeStderr}`);
    }

    try {
      const { stdout: branchOut } = await execFileAsync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: workDir });
      currentBranch = branchOut.trim() || branch;
    } catch {
      currentBranch = branch;
    }

    try {
      const { stdout: commitOut } = await execFileAsync('git', ['log', '-1', '--oneline'], { cwd: workDir });
      lastCommit = commitOut.trim();
    } catch {
      lastCommit = 'Žádné předchozí commity nebyly nalezeny.';
    }

    const lines = statusOutput.split('\n').filter((l) => l.trim().length > 0);
    const files: GitFileChange[] = [];
    const forbiddenFiles: string[] = [];

    for (const line of lines) {
      const statusCode = line.substring(0, 2).trim() || line.substring(0, 2);
      let filePath = line.substring(3).trim();
      if (filePath.includes(" -> ")) {
        const parts = filePath.split(" -> ");
        filePath = parts[parts.length - 1];
      }
      if (filePath.startsWith("\"") && filePath.endsWith("\"")) {
        filePath = filePath.slice(1, -1);
      }
      const isRisk = isForbiddenFile(filePath);

      if (isRisk) {
        forbiddenFiles.push(filePath);
      }

      files.push({
        status: statusCode,
        statusDescription: describeGitStatus(statusCode),
        file: filePath,
        isSecretRisk: isRisk,
      });
    }

    const secretRiskDetected = forbiddenFiles.length > 0;

    return {
      repository: repo,
      branch,
      hasToken: !!token,
      clean: files.length === 0,
      fileCount: files.length,
      files,
      secretRiskDetected,
      forbiddenFiles,
      currentBranch,
      lastCommit,
      workTreeAvailable: true,
    };
  }

  static async publishToGithub(
    user: User,
    commitMessage: string,
    ipAddress: string = '127.0.0.1'
  ): Promise<PublishResult> {
    return publishToGithubImpl(user, commitMessage, ipAddress);
  }

  static async forcePushToGithub(
    user: User,
    commitMessage: string,
    ipAddress: string = '127.0.0.1'
  ): Promise<PublishResult> {
    return forcePushToGithubImpl(user, commitMessage, ipAddress);
  }

  public static async suggestPushName(): Promise<{ suggestedName: string; source: 'gemini' | 'fallback' }> {
    const workDir = this.resolveWorkDir();
    await this.requireWorkTree(workDir);

    let diffText = '';
    let changedFiles: string[] = [];

    try {
      const { stdout: diffOut } = await execFileAsync('git', ['diff', 'HEAD'], { cwd: workDir });
      diffText = diffOut || '';
    } catch (err) {
      // Non-fatal if HEAD diff fails
    }

    try {
      const { stdout: statusOut } = await execFileAsync('git', ['status', '--porcelain'], { cwd: workDir });
      const lines = statusOut.split('\n').filter((l) => l.trim().length > 0);
      changedFiles = lines.map((l) => l.trim().substring(2).trim());

      if (!diffText.trim() && lines.length > 0) {
        diffText = lines.join('\n');
      }
    } catch (err) {
      // Non-fatal if status fails
    }

    const truncatedDiff = diffText.substring(0, 3000);

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && truncatedDiff.trim().length > 0) {
      try {
        // Registr jako brána i pro Gemini; git diff může obsahovat cokoliv,
        // proto sensitiveData. Bez povoleného modelu se použije záložní název.
        const { aiModelRegistry } = await import('./ai/aiModelRegistry');
        const route = await aiModelRegistry.getRoute({
          preferredProviderKey: 'gemini',
          sensitiveData: true,
        });
        if (!route || route.providerKey !== 'gemini') {
          throw new Error('AI_PROVIDER_UNAVAILABLE: Registr AI modelů nepovolil žádný Gemini model pro citlivá data.');
        }
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const prompt = `Jsi vývojářský asistent. Analýzou následujícího git diffu/změn vytvoř výstižný jednovětný název commitu/pushe v češtině.
Formát MUSÍ být striktně: typ(oblast): popis
Kde 'typ' je např. feat, fix, chore, refactor, style, docs, a 'oblast' např. admin, ui, auth, db, api, build.
Odpověz POUZE vygenerovaným názvem bez uvozovek a bez jakýchkoliv dalších komentářů.
Příklad: feat(admin): přihlašování přes MojeID

Git diff / změny:
${truncatedDiff}`;

        let responseText = '';
        const response = await ai.models.generateContent({
          model: route.modelName,
          contents: prompt,
        });
        responseText = response.text || '';

        const name = responseText.trim().replace(/^["'`]/, '').replace(/["'`]$/, '').trim();
        if (name.length > 0) {
          return { suggestedName: name, source: 'gemini' };
        }
      } catch (aiErr: any) {
        if (aiErr && aiErr.status === 429) {
          console.warn('[GithubPublisherService] Gemini quota exceeded (429), falling back to simple name.');
        } else {
          console.warn('[GithubPublisherService] Gemini push name generation failed, falling back:', aiErr);
        }
      }
    }

    // Fallback generation based on changed file names
    let fallbackName = 'chore(repo): aktualizace projektu';
    if (changedFiles.length > 0) {
      const fileCount = changedFiles.length;
      const sampleFiles = changedFiles.slice(0, 2).map((f) => path.basename(f));

      let scope = 'app';
      let type = 'feat';

      if (changedFiles.some((f) => f.includes('admin') || f.includes('GitHubPublisher'))) {
        scope = 'admin';
      } else if (changedFiles.some((f) => f.includes('db') || f.includes('prisma'))) {
        scope = 'db';
      } else if (changedFiles.some((f) => f.includes('auth') || f.includes('User'))) {
        scope = 'auth';
      } else if (changedFiles.some((f) => f.includes('server.ts') || f.includes('api'))) {
        scope = 'api';
      } else if (changedFiles.some((f) => f.includes('components') || f.includes('ui'))) {
        scope = 'ui';
      }

      if (changedFiles.every((f) => f.endsWith('.md') || f.endsWith('.json') || f.endsWith('.config.ts'))) {
        type = 'chore';
      }

      fallbackName = `${type}(${scope}): úprava ${sampleFiles.join(', ')}${fileCount > 2 ? ` a dalších ${fileCount - 2} souborů` : ''}`;
    }

    return { suggestedName: fallbackName, source: 'fallback' };
  }

  // --- COPILOT CONTROL PLANE METHODS ---

  public static async createCopilotBranch(user: User, branchName: string, ip?: string): Promise<any> {
    const workDir = this.resolveWorkDir();
    try {
      this.validateCopilotBranch(branchName);
      await this.requireWorkTree(workDir);
      await execFileAsync('git', ['checkout', '-b', branchName], { cwd: workDir });
      if (user) {
        await AuditService.recordLog('CREATE', 'COPILOT_BRANCH', `Vytvořena větev ${branchName}`, user, ip || '127.0.0.1');
      }
      return { success: true, branch: branchName };
    } catch (err: any) {
      return { success: false, error: redactGithubSecret(err.message || 'Nepodařilo se vytvořit větev', this.getToken()) };
    }
  }

  public static async publishCopilotBranch(user: User, branchName: string, commitMessage: string, ip?: string): Promise<any> {
    const workDir = this.resolveWorkDir();
    const token = this.getToken();
    try {
      this.validateCopilotBranch(branchName);
      if (!token) throw new Error('Přístup ke GitHubu není na serveru nastavený.');
      await this.requireWorkTree(workDir);
      const status = await this.getStatus();
      if (status.secretRiskDetected) {
        throw new Error(`Publikování zastaveno: citlivé soubory (${status.forbiddenFiles.join(', ')}).`);
      }
      if (!status.clean) {
        await execFileAsync('git', ['add', '-A'], { cwd: workDir });
        await execFileAsync('git', ['commit', '-m', commitMessage || `feat(copilot): update on ${branchName}`], { cwd: workDir });
      }
      const remoteUrl = `https://github.com/${this.getRepo()}.git`;
      await execFileAsync('git', ['push', remoteUrl, `HEAD:${branchName}`], { cwd: workDir, env: gitAuthEnv(token) });
      if (user) {
        await AuditService.recordLog('PUBLISH', 'COPILOT_BRANCH', `Publikována větev ${branchName}`, user, ip || '127.0.0.1');
      }
      return { success: true, branch: branchName, pushed: true };
    } catch (err: any) {
      return { success: false, error: redactGithubSecret(err.stderr || err.message || 'Nepodařilo se publikovat větev', token) };
    }
  }

  public static async createPullRequest(user: User, branchName: string, title: string, body?: string, ip?: string): Promise<any> {
    const token = this.getToken();
    try {
      this.validateCopilotBranch(branchName);
      if (!token) throw new Error('Přístup ke GitHubu není na serveru nastavený.');
      const res = await fetch(`https://api.github.com/repos/${this.getRepo()}/pulls`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'tatovacesta-admin',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: title || branchName, body: body || '', head: branchName, base: this.getBranch() }),
        signal: AbortSignal.timeout(8000),
      });
      const data: any = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, branch: branchName, status: 'FAILED', error: `GitHub PR odmítl (HTTP ${res.status}).` };
      }
      if (user) {
        await AuditService.recordLog('CREATE', 'COPILOT_PR', `Vytvořen PR #${data.number} pro větev ${branchName}`, user, ip || '127.0.0.1');
      }
      return { success: true, branch: branchName, title, status: 'CREATED', number: data.number, url: data.html_url };
    } catch (err: any) {
      return { success: false, branch: branchName, status: 'FAILED', error: redactGithubSecret(err.message || 'PR se nepodařilo vytvořit', token) };
    }
  }

  public static async getCiStatus(_user: User, branchName: string, _ip?: string): Promise<any> {
    const token = this.getToken();
    const branch = branchName || this.getBranch();
    if (!isValidBranchName(branch)) {
      return { success: false, branch, ciStatus: 'NOT_VERIFIED', checks: [], error: 'Neplatný název větve.' };
    }
    if (!token) {
      return { success: false, branch, ciStatus: 'NOT_VERIFIED', checks: [], error: 'Přístup ke GitHubu není na serveru nastavený.' };
    }
    try {
      const res = await fetch(
        `https://api.github.com/repos/${this.getRepo()}/actions/runs?branch=${encodeURIComponent(branch)}&per_page=5`,
        {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'tatovacesta-admin' },
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!res.ok) {
        return { success: false, branch, ciStatus: 'NOT_VERIFIED', checks: [], error: `GitHub CI stav nevrátil (HTTP ${res.status}).` };
      }
      const data: any = await res.json().catch(() => ({}));
      const runs = Array.isArray(data.workflow_runs) ? data.workflow_runs : [];
      if (runs.length === 0) {
        return { success: true, branch, ciStatus: 'NO_RUNS', checks: [] };
      }
      const latest = runs[0];
      return {
        success: true,
        branch,
        ciStatus: latest.status === 'completed' ? String(latest.conclusion || 'unknown').toUpperCase() : String(latest.status || 'unknown').toUpperCase(),
        checks: runs.map((run: any) => ({ name: run.name, status: run.status, conclusion: run.conclusion, url: run.html_url })),
      };
    } catch (err: any) {
      return { success: false, branch, ciStatus: 'NOT_VERIFIED', checks: [], error: redactGithubSecret(err.message || 'CI stav se nepodařilo načíst', token) };
    }
  }

  private static async fetchAllPages(url: string, token: string): Promise<any[]> {
    const results: any[] = [];
    let nextUrl: string | null = url;

    while (nextUrl) {
      const res = await fetch(nextUrl, {
        headers: {
          'Authorization': `token ${token}`,
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'aistudio-build'
        }
      });
      if (!res.ok) {
        throw new Error(`GitHub API error: ${res.status}`);
      }
      const data = await res.json();
      
      if (Array.isArray(data)) {
        results.push(...data);
      } else if (data && Array.isArray(data.files)) {
        results.push(...data.files);
      } else {
        results.push(data);
      }
      
      const linkHeader = res.headers && typeof res.headers.get === 'function' ? res.headers.get('Link') : null;
      nextUrl = null;
      if (linkHeader) {
        const links = linkHeader.split(',');
        for (const link of links) {
          const match = link.match(/<([^>]+)>;\s*rel="next"/);
          if (match) {
            nextUrl = match[1];
            break;
          }
        }
      }
    }
    return results;
  }

  static async verifyRemoteCommitViaApi(
    repo: string,
    branch: string,
    localSha: string,
    expectedFiles: string[],
    token: string,
    isAudit: boolean = false
  ): Promise<VerificationResult> {
    const timestamp = new Date().toISOString();
    const result: VerificationResult = {
      repository: repo,
      branch,
      remoteHeadSha: null,
      implementationCommits: [],
      auditCommits: [],
      verifiedFiles: [],
      verificationStatus: 'FAILED',
      verifiedAt: timestamp,
      verificationMethod: 'GITHUB_API_TOKEN',
      reason: 'Unknown error',
    };

    if (!token) {
      result.reason = 'GITHUB_TOKEN_UNAVAILABLE';
      return result;
    }

    try {
      const branchUrl = `https://api.github.com/repos/${repo}/branches/${branch}`;
      const branchRes = await fetch(branchUrl, {
        headers: {
          'Authorization': `token ${token}`,
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'aistudio-build'
        }
      });

      if (!branchRes.ok) {
        result.reason = `Branch verification failed: ${branchRes.status}`;
        return result;
      }

      const branchData: any = await branchRes.json();
      result.remoteHeadSha = branchData.commit?.sha || null;

      const commitUrl = `https://api.github.com/repos/${repo}/commits/${localSha}?per_page=100`;
      let remoteFiles: string[] = [];
      try {
        const commitFiles = await GithubPublisherService.fetchAllPages(commitUrl, token);
        commitFiles.forEach((f: any) => {
          if (!f) return;
          if (f.filename) remoteFiles.push(f.filename);
          if (f.previous_filename) remoteFiles.push(f.previous_filename);
        });
      } catch (err: any) {
        result.reason = `Commit verification failed: ${err.message}`;
        return result;
      }
      
      const missingFiles = expectedFiles.filter(f => !remoteFiles.includes(f));
      if (missingFiles.length > 0) {
        result.reason = `Missing expected files in remote commit: ${missingFiles.join(', ')}`;
        return result;
      }

      const commitRecord = { sha: localSha, changedFiles: remoteFiles };
      if (isAudit) {
        result.auditCommits.push(commitRecord);
      } else {
        result.implementationCommits.push(commitRecord);
      }
      result.verifiedFiles = expectedFiles;

      let isReachable = false;
      if (result.remoteHeadSha === localSha) {
        isReachable = true;
      } else {
        const listCommitsUrl = `https://api.github.com/repos/${repo}/commits?sha=${branch}&per_page=100`;
        try {
          const listCommits = await GithubPublisherService.fetchAllPages(listCommitsUrl, token);
          isReachable = listCommits.some((c: any) => c.sha === localSha);
        } catch (err: any) {
        }
      }

      if (!isReachable) {
        result.reason = `Commit ${localSha} not reachable from branch ${branch} HEAD (${result.remoteHeadSha})`;
        return result;
      }

      result.verificationStatus = 'VERIFIED';
      result.reason = undefined;
      return result;
    } catch (error: any) {
      result.reason = redactGithubSecret(`API verification error: ${error.message || error}`, token);
      return result;
    }
  }
}
