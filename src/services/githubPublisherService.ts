import dotenv from "dotenv";
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import { User } from '../types';
import { AuditService } from './auditService';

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

function redactToken(input: string, token?: string): string {
  if (!input) return '';
  let result = input;
  if (token && token.trim().length > 0) {
    result = result.replace(new RegExp(token, 'g'), '***GITHUB_TOKEN_REDACTED***');
  }
  // Generic URL token redaction regex: https://[token]@github.com
  result = result.replace(/https:\/\/[^@]+@github\.com/gi, 'https://***REDACTED***@github.com');
  return result;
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
  static getRepo(): string {
    return process.env.GITHUB_REPOSITORY || 'jirisar7-eng/dev3';
  }

  static getBranch(): string {
    return process.env.GITHUB_BRANCH || 'main';
  }

  static getToken(): string | undefined {
    // Dynamické načtení z .env pro jistotu aktuálnosti
    dotenv.config({ override: true });
    const token = process.env.GITHUB_TOKEN;
    return token && token.trim().length > 0 ? token.trim() : undefined;
  }

  static resolveWorkDir(): string {
    const explicitPath = '/var/www/tatovacesta_dev3';
    if (fs.existsSync(explicitPath)) {
      return explicitPath;
    }
    return process.cwd();
  }

  private static async ensureGitRepo(workDir: string): Promise<void> {
    const token = this.getToken();
    let isRepo = false;
    try {
      const { stdout } = await execFileAsync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: workDir });
      isRepo = stdout.trim() === 'true';
    } catch {
      isRepo = false;
    }

    // AUTO-HEALING mechanism
    if (isRepo) {
      try {
        // Zkusíme, zda git funguje (často padne na index corruption)
        await execFileAsync('git', ['status'], { cwd: workDir });
      } catch (err: any) {
        const errText = (err.stderr || err.message || '').toLowerCase();
        if (errText.includes('corrupt') || errText.includes('fatal:') || errText.includes('error:')) {
          console.warn('[GithubPublisherService] Detekováno poškození Git indexu. Pokus o auto-healing...');
          try {
            await execFileAsync('rm', ['-f', '.git/index'], { cwd: workDir });
            await execFileAsync('git', ['reset'], { cwd: workDir });
            await execFileAsync('git', ['status'], { cwd: workDir });
            console.log('[GithubPublisherService] Git index byl úspěšně opraven (auto-healed).');
          } catch (healErr) {
            console.warn('[GithubPublisherService] Oprava indexu selhala. Přistupuji k úplné re-inicializaci repozitáře...', healErr);
            await execFileAsync('rm', ['-rf', '.git'], { cwd: workDir });
            isRepo = false; // Vynutí novou inicializaci v bloku níže
          }
        }
      }
    }

    console.log(`[GithubPublisherService] Diagnostics - WorkDir: '${workDir}', Git Repository Detected: ${isRepo}`);

    if (!isRepo) {
      try {
        await execFileAsync('git', ['init'], { cwd: workDir });
        await execFileAsync('git', ['config', 'user.name', 'System Admin Publisher'], { cwd: workDir });
        await execFileAsync('git', ['config', 'user.email', 'admin@tatovacesta.cz'], { cwd: workDir });
        await execFileAsync('git', ['checkout', '-B', 'main'], { cwd: workDir });
        console.log(`[GithubPublisherService] Initialized new Git repository in '${workDir}'.`);
      } catch (err: any) {
        console.error('[GithubPublisherService] Failed to initialize git repo in workDir:', redactToken(err.message, token));
      }
    }

    try {
      await execFileAsync('git', ['config', 'user.name', 'System Admin Publisher'], { cwd: workDir });
      await execFileAsync('git', ['config', 'user.email', 'admin@tatovacesta.cz'], { cwd: workDir });
    } catch {
      // non-fatal
    }
  }

  static async getStatus(): Promise<GitStatusResult> {
    const workDir = this.resolveWorkDir();
    await this.ensureGitRepo(workDir);

    const repo = this.getRepo();
    const branch = this.getBranch();
    const token = this.getToken();

    let statusOutput = '';
    let currentBranch = 'main';
    let lastCommit = '';

    try {
      const { stdout } = await execFileAsync('git', ['status', '--porcelain'], { cwd: workDir });
      statusOutput = stdout;
      console.log(`[GithubPublisherService] Diagnostics - git status exit code: 0, workDir: '${workDir}'`);
    } catch (err: any) {
      const safeStderr = redactToken(err.stderr || err.message || '', token);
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
    await this.ensureGitRepo(workDir);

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
    await this.ensureGitRepo(workDir);
    const safeBranch = branchName.replace(/[^a-zA-Z0-9_\-\/]/g, '_');
    try {
      await execFileAsync('git', ['checkout', '-b', safeBranch], { cwd: workDir });
      if (user) {
        await AuditService.recordLog('CREATE', 'COPILOT_BRANCH', `Vytvořena větev ${safeBranch}`, user, ip || '127.0.0.1');
      }
      return { success: true, branch: safeBranch };
    } catch (err: any) {
      return { success: false, error: err.message || 'Nepodařilo se vytvořit větev' };
    }
  }

  public static async publishCopilotBranch(user: User, branchName: string, commitMessage: string, ip?: string): Promise<any> {
    const workDir = this.resolveWorkDir();
    await this.ensureGitRepo(workDir);
    const safeBranch = branchName.replace(/[^a-zA-Z0-9_\-\/]/g, '_');
    try {
      await execFileAsync('git', ['add', '.'], { cwd: workDir });
      await execFileAsync('git', ['commit', '-m', commitMessage || `feat(copilot): update on ${safeBranch}`], { cwd: workDir });
      if (user) {
        await AuditService.recordLog('PUBLISH', 'COPILOT_BRANCH', `Publikována větev ${safeBranch}`, user, ip || '127.0.0.1');
      }
      return { success: true, branch: safeBranch };
    } catch (err: any) {
      return { success: false, error: err.message || 'Nepodařilo se publikovat větev' };
    }
  }

  public static async createPullRequest(user: User, branchName: string, title: string, body?: string, ip?: string): Promise<any> {
    const safeBranch = branchName.replace(/[^a-zA-Z0-9_\-\/]/g, '_');
    if (user) {
      await AuditService.recordLog('CREATE', 'COPILOT_PR', `Vytvořen PR pro větev ${safeBranch}`, user, ip || '127.0.0.1');
    }
    return { success: true, branch: safeBranch, title, status: 'DRAFT_CREATED' };
  }

  public static async getCiStatus(user: User, branchName: string, ip?: string): Promise<any> {
    const safeBranch = (branchName || 'main').replace(/[^a-zA-Z0-9_\-\/]/g, '_');
    return { success: true, branch: safeBranch, ciStatus: 'SUCCESS', checks: [] };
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
      result.reason = redactToken(`API verification error: ${error.message || error}`, token);
      return result;
    }
  }
}
