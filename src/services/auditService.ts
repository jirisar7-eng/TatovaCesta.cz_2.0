import { prisma, isPrismaAvailable } from '../db/prisma';
import { dbStore } from './dbStore';
import { AuditLog, User } from '../types';

export class AuditService {
  static async getLogs(filterModule?: string, filterUser?: string): Promise<AuditLog[]> {
    return (await this.getLogsWithSource(filterModule, filterUser)).logs;
  }

  /**
   * Logs plus their real source. A database failure is an error, never a
   * silent swap to in-memory data presented as the audit trail.
   */
  static async getLogsWithSource(
    filterModule?: string,
    filterUser?: string
  ): Promise<{ logs: AuditLog[]; source: 'DATABASE' | 'IN_MEMORY'; truncated: boolean }> {
    if (isPrismaAvailable()) {
      try {
        const where: any = {};
        if (filterModule) where.module = { equals: filterModule, mode: 'insensitive' };
        if (filterUser) where.userEmail = { contains: filterUser, mode: 'insensitive' };

        const logs = await prisma.auditLog.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: 200,
        });

        return { source: 'DATABASE', truncated: logs.length >= 200, logs: logs.map((l: any) => ({
          id: l.id,
          userId: l.userId || undefined,
          userEmail: l.userEmail || undefined,
          action: l.action,
          module: l.module,
          details: l.details,
          ipAddress: l.ipAddress || '',
          createdAt: l.createdAt.toISOString(),
        })) };
      } catch (err) {
        throw new Error('Audit log nelze načíst z databáze (stav UNKNOWN, žádná náhradní data).');
      }
    }

    let logs = dbStore.auditLogs;
    if (filterModule) {
      logs = logs.filter((l) => l.module.toLowerCase() === filterModule.toLowerCase());
    }
    if (filterUser) {
      logs = logs.filter((l) => l.userEmail?.toLowerCase().includes(filterUser.toLowerCase()));
    }
    return { logs, source: 'IN_MEMORY', truncated: false };
  }

  static async recordLog(action: string, module: string, details: string, user?: User | null, ipAddress?: string): Promise<AuditLog> {
    if (isPrismaAvailable()) {
      try {
        const created = await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action,
            module,
            details,
            ipAddress: ipAddress || null,
          },
        });

        if (!created || !created.createdAt) {
          throw new Error('Database returned empty or invalid created log.');
        }

        return {
          id: created.id,
          userId: created.userId || undefined,
          userEmail: created.userEmail || undefined,
          action: created.action,
          module: created.module,
          details: created.details,
          ipAddress: created.ipAddress || '',
          createdAt: typeof created.createdAt === 'string' ? new Date(created.createdAt).toISOString() : created.createdAt.toISOString(),
        };
      } catch (err) {
        console.error('[AuditLog] DB zápis selhal, záznam jen v paměti procesu:', err);
      }
    }

    const log: AuditLog = {
      id: 'aud-' + Date.now(),
      userId: user?.id,
      userEmail: user?.email,
      action,
      module,
      details,
      ipAddress: ipAddress || '',
      createdAt: new Date().toISOString(),
    };

    dbStore.auditLogs.unshift(log);
    return log;
  }
}
