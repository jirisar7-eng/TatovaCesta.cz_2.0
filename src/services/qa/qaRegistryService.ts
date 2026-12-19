import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execSync } from 'child_process';
import { prisma, isPrismaAvailable } from '../../db/prisma';

export interface ArtifactInfo {
  key: string;            // e.g. "SERVICE:CarePlanService", "ENDPOINT:GET:/api/health", "COMPONENT:ArticleCard", "PAGE:CareHubPage", "TEST:careHubHardening"
  name: string;
  type: 'SERVICE' | 'ENDPOINT' | 'COMPONENT' | 'PAGE' | 'TEST';
  filePath: string;
  contentHash: string;
  imports: string[];       // Array of filePaths or relative module names imported by this file
}

export interface IncrementalAuditPlan {
  totalItems: number;
  commitSha: string;
  itemsToSkip: Array<{ key: string; name: string; type: string; hash: string; status: string }>;
  itemsToRun: Array<{ key: string; name: string; type: string; hash: string; status: string; reason: 'NEW' | 'CHANGED' | 'DEPENDENCY_CHANGED' | 'PREVIOUSLY_FAILED' | 'NOT_TESTED' }>;
  dependencyEdges: Array<{ sourceKey: string; targetKey: string }>;
}

// In-Memory store fallback if Prisma/PostgreSQL is offline in dev/preview
const memoryRegistry = new Map<string, {
  id: string;
  key: string;
  name: string;
  type: string;
  filePath: string;
  contentHash: string;
  lastCommitSha?: string;
  status: string;
  lastVerifiedAt?: Date;
  lastResultJson?: string;
}>();

const memoryDependencies = new Set<string>(); // "sourceKey->targetKey"

// Pravdivé stavy registru (19. 12. 2026): FAILED smí znamenat jen
// skutečné selhání konkrétní položky (perItemFailure). Starší běhy
// označovaly FAILED hromadně všechny neověřené položky (1227 FAILED
// v produkci), ačkoli se jednotlivě vůbec netestovaly — takové
// záznamy jsou ve skutečnosti NOT_TESTED, ne selhání.
export const REGISTRY_STATUSES = ['VERIFIED', 'CHANGED', 'INVALIDATED', 'NOT_TESTED', 'FAILED', 'SKIPPED', 'DISCOVERED'] as const;

export function normalizeRegistryStatus(status: string, lastResultJson?: string | null): string {
  if (!(REGISTRY_STATUSES as readonly string[]).includes(status)) return 'NOT_TESTED';
  if (status !== 'FAILED') return status;
  try {
    const parsed = lastResultJson ? JSON.parse(lastResultJson) : null;
    if (parsed && parsed.perItemFailure === true) return 'FAILED';
  } catch { /* neplatný JSON = žádný důkaz selhání */ }
  return 'NOT_TESTED';
}

// Pravdivý pohled na položku registru při čtení (19. 12. 2026):
// - datum ověření smí nést jen VERIFIED položka; staré záznamy měly
//   lastVerifiedAt i u neověřených (23. 8. 2026 u 1229 NOT_TESTED),
//   což vypadalo jako ověření, ke kterému nikdy nedošlo;
// - když se obsah od uloženého hashe změnil, dřívější VERIFIED už
//   neplatí pro aktuální podobu: stav je CHANGED, ne VERIFIED.
export function normalizeRegistryItem<T extends {
  status: string; contentHash?: string | null; lastVerifiedAt?: unknown; lastResultJson?: string | null;
}>(item: T, discoveredHash?: string): T {
  let status = normalizeRegistryStatus(item.status, item.lastResultJson);
  if (discoveredHash && item.contentHash && item.contentHash !== discoveredHash && status !== 'DISCOVERED') {
    status = 'CHANGED';
  }
  return {
    ...item,
    status,
    contentHash: discoveredHash || item.contentHash,
    lastVerifiedAt: status === 'VERIFIED' ? item.lastVerifiedAt : null,
  };
}

export const qaRegistryService = {
  getGitCommitSha(): string {
    try {
      return execSync('git rev-parse --short HEAD', { stdio: 'pipe' }).toString().trim();
    } catch {
      return 'UNKNOWN';
    }
  },

  getGitInfo(): { currentCommitSha: string; previousCommitSha: string; changedFiles: string[] } {
    let currentCommitSha = 'UNKNOWN';
    let previousCommitSha = 'UNKNOWN';
    let changedFiles: string[] = [];

    try {
      currentCommitSha = execSync('git rev-parse --short HEAD', { stdio: 'pipe' }).toString().trim();
    } catch {}

    try {
      previousCommitSha = execSync('git rev-parse --short HEAD~1', { stdio: 'pipe' }).toString().trim();
    } catch {}

    try {
      const gitDiff = execSync('git diff --name-only HEAD~1 HEAD', { stdio: 'pipe' }).toString().trim();
      if (gitDiff) {
        changedFiles = gitDiff.split('\n').map(f => f.trim()).filter(Boolean);
      }
    } catch {}

    return { currentCommitSha, previousCommitSha, changedFiles };
  },

  computeHash(content: string): string {
    return crypto.createHash('sha256').update(content).digest('hex');
  },

  computeFileHash(filePath: string): string {
    try {
      const fullPath = path.isAbsolute(filePath) ? filePath : path.join(process.cwd(), filePath);
      if (fs.existsSync(fullPath)) {
        const content = fs.readFileSync(fullPath, 'utf-8');
        return this.computeHash(content);
      }
    } catch {
      // Fallback
    }
    return '0000000000000000000000000000000000000000000000000000000000000000';
  },

  discoverArtifacts(): ArtifactInfo[] {
    const rootDir = process.cwd();
    const srcDir = path.join(rootDir, 'src');
    const artifacts: ArtifactInfo[] = [];

    function walkDir(dir: string, callback: (filepath: string) => void) {
      if (!fs.existsSync(dir)) return;
      const files = fs.readdirSync(dir);
      for (const f of files) {
        if (f === 'node_modules' || f === 'dist' || f.startsWith('.')) continue;
        const dirPath = path.join(dir, f);
        if (fs.statSync(dirPath).isDirectory()) {
          walkDir(dirPath, callback);
        } else {
          callback(dirPath);
        }
      }
    }

    const allTsFiles: string[] = [];
    walkDir(srcDir, (f) => {
      if (f.endsWith('.ts') || f.endsWith('.tsx')) {
        allTsFiles.push(f);
      }
    });

    for (const fullPath of allTsFiles) {
      const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
      const filename = path.basename(relPath, path.extname(relPath));
      const content = fs.readFileSync(fullPath, 'utf-8');
      const hash = this.computeHash(content);

      // Extract imports from file
      const importMatches = Array.from(content.matchAll(/import\s+.*?from\s+['"]([^'"]+)['"]/g));
      const imports = importMatches.map(m => m[1]);

      if (relPath.startsWith('src/services/')) {
        artifacts.push({
          key: `SERVICE:${filename}`,
          name: filename,
          type: 'SERVICE',
          filePath: relPath,
          contentHash: hash,
          imports
        });
      } else if (relPath.startsWith('src/components/')) {
        artifacts.push({
          key: `COMPONENT:${filename}`,
          name: filename,
          type: 'COMPONENT',
          filePath: relPath,
          contentHash: hash,
          imports
        });
      } else if (relPath.startsWith('src/pages/')) {
        artifacts.push({
          key: `PAGE:${filename}`,
          name: filename,
          type: 'PAGE',
          filePath: relPath,
          contentHash: hash,
          imports
        });
      } else if (relPath.startsWith('src/tests/') || relPath.startsWith('src/routes/')) {
        if (relPath.startsWith('src/tests/')) {
          artifacts.push({
            key: `TEST:${filename}`,
            name: filename,
            type: 'TEST',
            filePath: relPath,
            contentHash: hash,
            imports
          });
        }
      }
    }

    // Discover API Endpoints from routes and server.ts (i kořenový
    // server.ts mimo src/, dřív jeho endpointy v registru chyběly)
    const rootServer = path.join(rootDir, 'server.ts');
    const routeFiles = allTsFiles.filter(f => f.includes('/routes/'));
    if (fs.existsSync(rootServer)) routeFiles.push(rootServer);
    for (const fullPath of routeFiles) {
      const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
      const content = fs.readFileSync(fullPath, 'utf-8');
      const routeMatches = content.matchAll(/(?:router|app)\.(get|post|put|delete|patch)\s*\(\s*['"]([^'"]+)['"]/g);
      for (const match of routeMatches) {
        const method = match[1].toUpperCase();
        const routePath = match[2];
        const key = `ENDPOINT:${method}:${routePath}`;
        artifacts.push({
          key,
          name: `${method} ${routePath}`,
          type: 'ENDPOINT',
          filePath: relPath,
          contentHash: this.computeHash(`${method}:${routePath}:${relPath}:${content.length}`),
          imports: []
        });
      }
    }

    // Jedinečné klíče (19. 12. 2026): klíč jen z názvu souboru se
    // srážel u stejnojmenných souborů (types/index/OverviewTab...,
    // 54 kolizí) a u stejné cesty endpointu ve více souborech —
    // položky si přepisovaly hash i stav. Jedinečný název si klíč
    // drží, srážející se dostanou do klíče cestu. Přesné duplicity
    // (stejný klíč i soubor) se sloučí do jedné položky.
    const baseKeyCounts = new Map<string, number>();
    for (const a of artifacts) baseKeyCounts.set(a.key, (baseKeyCounts.get(a.key) || 0) + 1);
    const seen = new Set<string>();
    const unique: ArtifactInfo[] = [];
    for (const a of artifacts) {
      if ((baseKeyCounts.get(a.key) || 0) > 1) {
        a.key = a.type === 'ENDPOINT'
          ? `${a.key}@${a.filePath}`
          : `${a.type}:${a.filePath.replace(/\.(ts|tsx)$/, '')}`;
      }
      if (seen.has(a.key)) continue;
      seen.add(a.key);
      unique.push(a);
    }
    return unique;
  },

  async syncAndBuildGraph(isFullAudit = false): Promise<IncrementalAuditPlan> {
    const commitSha = this.getGitCommitSha();
    const artifacts = this.discoverArtifacts();

    // Map filename to key for dependency graph construction
    // Vazba podle názvu jen tam, kde je název jedinečný; u
    // stejnojmenných souborů by hrana mířila na náhodnou položku.
    const nameCounts = new Map<string, number>();
    for (const a of artifacts) nameCounts.set(a.name, (nameCounts.get(a.name) || 0) + 1);
    const filenameToKeyMap = new Map<string, string>();
    for (const a of artifacts) {
      if (nameCounts.get(a.name) === 1) filenameToKeyMap.set(a.name, a.key);
    }

    // Build dependency edges (source -> target)
    const dependencyEdges: Array<{ sourceKey: string; targetKey: string }> = [];
    for (const artifact of artifacts) {
      for (const imp of artifact.imports) {
        const baseImportName = path.basename(imp);
        if (filenameToKeyMap.has(baseImportName)) {
          const targetKey = filenameToKeyMap.get(baseImportName)!;
          if (targetKey !== artifact.key) {
            dependencyEdges.push({ sourceKey: artifact.key, targetKey });
          }
        }
      }
    }

    // Fetch existing registry from DB / Memory
    let dbItemsMap = new Map<string, any>();
    if (isPrismaAvailable()) {
      try {
        const dbItems = await prisma.qARegistryItem.findMany({
          include: { dependencies: true, dependents: true }
        });
        if (Array.isArray(dbItems) && dbItems.length > 0) {
          for (const item of dbItems) {
            dbItemsMap.set(item.key, item);
          }
        }
      } catch {
        dbItemsMap = memoryRegistry;
      }
    } else {
      dbItemsMap = memoryRegistry;
    }

    const itemsToSkip: IncrementalAuditPlan['itemsToSkip'] = [];
    const itemsToRun: IncrementalAuditPlan['itemsToRun'] = [];

    // Track which items changed or are new
    const changedKeys = new Set<string>();

    for (const artifact of artifacts) {
      const existing = dbItemsMap.get(artifact.key);

      if (isFullAudit) {
        itemsToRun.push({
          key: artifact.key,
          name: artifact.name,
          type: artifact.type,
          hash: artifact.contentHash,
          status: 'CHANGED',
          reason: existing ? 'CHANGED' : 'NEW'
        });
        continue;
      }

      if (!existing) {
        // New item -> DISCOVER & RUN
        itemsToRun.push({
          key: artifact.key,
          name: artifact.name,
          type: artifact.type,
          hash: artifact.contentHash,
          status: 'DISCOVERED',
          reason: 'NEW'
        });
        changedKeys.add(artifact.key);
      } else if (existing.contentHash !== artifact.contentHash) {
        // Changed content -> CHANGED & RUN
        itemsToRun.push({
          key: artifact.key,
          name: artifact.name,
          type: artifact.type,
          hash: artifact.contentHash,
          status: 'CHANGED',
          reason: 'CHANGED'
        });
        changedKeys.add(artifact.key);
      } else if (normalizeRegistryStatus(existing.status, existing.lastResultJson) === 'FAILED') {
        // Skutečné selhání konkrétní položky -> RUN znovu
        itemsToRun.push({
          key: artifact.key,
          name: artifact.name,
          type: artifact.type,
          hash: artifact.contentHash,
          status: 'FAILED',
          reason: 'PREVIOUSLY_FAILED'
        });
      } else if (normalizeRegistryStatus(existing.status, existing.lastResultJson) === 'NOT_TESTED') {
        // Neověřená položka (vč. starých hromadných FAILED) -> RUN,
        // stav pravdivě NOT_TESTED, ne FAILED.
        itemsToRun.push({
          key: artifact.key,
          name: artifact.name,
          type: artifact.type,
          hash: artifact.contentHash,
          status: 'NOT_TESTED',
          reason: 'NOT_TESTED'
        });
      }
    }

    // Propagate invalidation to dependent items
    if (!isFullAudit && changedKeys.size > 0) {
      const queue = Array.from(changedKeys);
      const visited = new Set<string>(changedKeys);

      while (queue.length > 0) {
        const currentChangedKey = queue.shift()!;
        // Find items that depend on currentChangedKey
        const dependents = dependencyEdges.filter(edge => edge.targetKey === currentChangedKey);
        for (const dep of dependents) {
          if (!visited.has(dep.sourceKey)) {
            visited.add(dep.sourceKey);
            queue.push(dep.sourceKey);

            // Add to itemsToRun if not already present
            const artifact = artifacts.find(a => a.key === dep.sourceKey);
            if (artifact && !itemsToRun.some(i => i.key === dep.sourceKey)) {
              itemsToRun.push({
                key: artifact.key,
                name: artifact.name,
                type: artifact.type,
                hash: artifact.contentHash,
                status: 'INVALIDATED',
                reason: 'DEPENDENCY_CHANGED'
              });
            }
          }
        }
      }
    }

    // Remaining unchanged items -> SKIP ONLY if a persistent record exists with VERIFIED status
    if (!isFullAudit) {
      const runKeySet = new Set(itemsToRun.map(i => i.key));
      for (const artifact of artifacts) {
        if (!runKeySet.has(artifact.key)) {
          const existing = dbItemsMap.get(artifact.key);
          if (existing && existing.status === 'VERIFIED') {
            itemsToSkip.push({
              key: artifact.key,
              name: artifact.name,
              type: artifact.type,
              hash: artifact.contentHash,
              status: 'VERIFIED'
            });
          } else {
            // Unverified or missing persistent record -> MUST be audited
            itemsToRun.push({
              key: artifact.key,
              name: artifact.name,
              type: artifact.type,
              hash: artifact.contentHash,
              status: existing ? normalizeRegistryStatus(existing.status, existing.lastResultJson) : 'DISCOVERED',
              reason: 'NEW'
            });
          }
        }
      }
    }

    // Zastaralé položky (smazané/přejmenované soubory, staré klíče po
    // opravě kolizí) z registru pryč — jinak navždy nafukují
    // NOT_TESTED. Jen při úspěšném discovery, nikdy při prázdném.
    if (artifacts.length > 0) {
      const discoveredKeys = new Set(artifacts.map(a => a.key));
      for (const key of Array.from(memoryRegistry.keys())) {
        if (!discoveredKeys.has(key)) memoryRegistry.delete(key);
      }
      if (isPrismaAvailable()) {
        try {
          await prisma.qARegistryItem.deleteMany({ where: { key: { notIn: Array.from(discoveredKeys) } } });
        } catch { /* přehled zastaralé stejně odfiltruje při čtení */ }
      }
    }

    // Persist/update registry items in database / memory
    for (const item of itemsToRun) {
      await this.upsertRegistryItem(item.key, item.name, item.type, item.hash, item.status, commitSha);
    }
    for (const item of itemsToSkip) {
      await this.upsertRegistryItem(item.key, item.name, item.type, item.hash, 'VERIFIED', commitSha);
    }

    // Ensure all discovered artifacts exist in memoryRegistry
    for (const artifact of artifacts) {
      if (!memoryRegistry.has(artifact.key)) {
        memoryRegistry.set(artifact.key, {
          id: `mem-${artifact.key}`,
          key: artifact.key,
          name: artifact.name,
          type: artifact.type,
          filePath: artifact.filePath,
          contentHash: artifact.contentHash,
          status: 'DISCOVERED',
          lastCommitSha: commitSha
        });
      }
    }

    // Persist dependency graph edges
    for (const edge of dependencyEdges) {
      await this.upsertDependencyEdge(edge.sourceKey, edge.targetKey);
    }

    return {
      totalItems: artifacts.length,
      commitSha,
      itemsToSkip,
      itemsToRun,
      dependencyEdges
    };
  },

  async upsertRegistryItem(key: string, name: string, type: string, hash: string, status: string, commitSha: string): Promise<void> {
    // Always update in-memory store
    const existing = memoryRegistry.get(key) || {
      id: `mem-${key}`,
      key,
      name,
      type,
      filePath: '',
      contentHash: hash,
      status,
      lastCommitSha: commitSha
    };
    existing.contentHash = hash;
    existing.status = status;
    if (status !== 'VERIFIED') existing.lastVerifiedAt = undefined;
    existing.lastCommitSha = commitSha;
    memoryRegistry.set(key, existing);

    if (isPrismaAvailable()) {
      try {
        await prisma.qARegistryItem.upsert({
          where: { key },
          update: {
            contentHash: hash,
            status,
            ...(status !== 'VERIFIED' ? { lastVerifiedAt: null } : {}),
            lastCommitSha: commitSha,
            updatedAt: new Date()
          },
          create: {
            key,
            name,
            type,
            contentHash: hash,
            status,
            lastCommitSha: commitSha
          }
        });
      } catch {
        // Fallback already updated memory
      }
    }
  },

  async markItemVerified(key: string, resultDetails?: any): Promise<void> {
    const commitSha = this.getGitCommitSha();
    const resultJson = resultDetails ? JSON.stringify(resultDetails) : null;

    // Always update memory store
    const existing: {
      id: string;
      key: string;
      name: string;
      type: string;
      filePath: string;
      contentHash: string;
      lastCommitSha?: string;
      status: string;
      lastVerifiedAt?: Date;
      lastResultJson?: string;
    } = memoryRegistry.get(key) || {
      id: `mem-${key}`,
      key,
      name: key,
      type: key.split(':')[0] || 'COMPONENT',
      filePath: '',
      contentHash: '',
      status: 'VERIFIED',
      lastCommitSha: commitSha
    };
    existing.status = 'VERIFIED';
    existing.lastVerifiedAt = new Date();
    existing.lastCommitSha = commitSha;
    existing.lastResultJson = resultJson || undefined;
    memoryRegistry.set(key, existing);

    if (isPrismaAvailable()) {
      try {
        await prisma.qARegistryItem.update({
          where: { key },
          data: {
            status: 'VERIFIED',
            lastVerifiedAt: new Date(),
            lastCommitSha: commitSha,
            lastResultJson: resultJson
          }
        });
      } catch {
        // Ignore
      }
    }
  },

  // Položka se v tomto běhu jednotlivě netestovala: pravdivý stav je
  // NOT_TESTED (neověřeno), nikdy FAILED. FAILED patří jen skutečnému
  // selhání konkrétní položky přes markItemFailed.
  async markItemNotTested(key: string, details?: any): Promise<void> {
    const resultJson = details ? JSON.stringify({ ...details, perItemFailure: false }) : null;
    const existing: any = memoryRegistry.get(key) || {
      id: `mem-${key}`, key, name: key,
      type: key.split(':')[0] || 'COMPONENT',
      filePath: '', contentHash: '', status: 'NOT_TESTED'
    };
    existing.status = 'NOT_TESTED';
    existing.lastVerifiedAt = undefined;
    existing.lastResultJson = resultJson || undefined;
    memoryRegistry.set(key, existing);
    if (isPrismaAvailable()) {
      try {
        await prisma.qARegistryItem.update({
          where: { key },
          data: { status: 'NOT_TESTED', lastVerifiedAt: null, lastResultJson: resultJson }
        });
      } catch { /* fallback v paměti už aktualizovaný */ }
    }
  },

  async markItemFailed(key: string, errorDetails?: any): Promise<void> {
    const resultJson = JSON.stringify({ ...(errorDetails || {}), perItemFailure: true });

    // Always update memory store
    const existing: {
      id: string;
      key: string;
      name: string;
      type: string;
      filePath: string;
      contentHash: string;
      lastCommitSha?: string;
      status: string;
      lastVerifiedAt?: Date;
      lastResultJson?: string;
    } = memoryRegistry.get(key) || {
      id: `mem-${key}`,
      key,
      name: key,
      type: key.split(':')[0] || 'COMPONENT',
      filePath: '',
      contentHash: '',
      status: 'FAILED'
    };
    existing.status = 'FAILED';
    existing.lastVerifiedAt = undefined;
    existing.lastResultJson = resultJson || undefined;
    memoryRegistry.set(key, existing);

    if (isPrismaAvailable()) {
      try {
        await prisma.qARegistryItem.update({
          where: { key },
          data: {
            status: 'FAILED',
            lastVerifiedAt: null,
            lastResultJson: resultJson
          }
        });
      } catch {
        // Ignore
      }
    }
  },

  async upsertDependencyEdge(sourceKey: string, targetKey: string): Promise<void> {
    memoryDependencies.add(`${sourceKey}->${targetKey}`);

    if (isPrismaAvailable()) {
      try {
        const sourceItem = await prisma.qARegistryItem.findUnique({ where: { key: sourceKey } });
        const targetItem = await prisma.qARegistryItem.findUnique({ where: { key: targetKey } });

        if (sourceItem && targetItem) {
          await prisma.qADependency.upsert({
            where: {
              sourceId_targetId: {
                sourceId: sourceItem.id,
                targetId: targetItem.id
              }
            },
            update: {},
            create: {
              sourceId: sourceItem.id,
              targetId: targetItem.id,
              type: 'IMPORTS'
            }
          });
        }
      } catch {
        // Ignore
      }
    }
  },

  async getRegistryOverview() {
    // Přehled se skládá z aktuálního discovery: zastaralé řádky
    // (smazané soubory, staré klíče) se nezobrazují, objevené prvky
    // bez záznamu jsou pravdivě DISCOVERED a změněný obsah ruší
    // dřívější VERIFIED (viz normalizeRegistryItem).
    const artifacts = this.discoverArtifacts();
    const rowsByKey = new Map<string, any>();
    if (isPrismaAvailable()) {
      try {
        const items = await prisma.qARegistryItem.findMany({
          include: { dependencies: { include: { target: true } }, dependents: { include: { source: true } } },
          orderBy: { key: 'asc' }
        });
        if (Array.isArray(items)) {
          for (const item of items) rowsByKey.set(item.key, item);
        }
      } catch {
        // Fallback to memory below
      }
    }
    if (rowsByKey.size === 0) {
      for (const item of memoryRegistry.values()) rowsByKey.set(item.key, item);
    }

    return artifacts.map((artifact) => {
      const row = rowsByKey.get(artifact.key);
      if (!row) {
        return {
          id: `discovered-${artifact.key}`,
          key: artifact.key,
          name: artifact.name,
          type: artifact.type,
          filePath: artifact.filePath,
          contentHash: artifact.contentHash,
          status: 'DISCOVERED',
          lastVerifiedAt: null,
          dependencies: [],
          dependents: []
        };
      }
      return {
        ...normalizeRegistryItem(row, artifact.contentHash),
        name: artifact.name,
        type: artifact.type,
        filePath: artifact.filePath,
        dependencies: row.dependencies || [],
        dependents: row.dependents || []
      };
    }).sort((a, b) => a.key.localeCompare(b.key));
  }
};
