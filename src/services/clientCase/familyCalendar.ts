import { randomUUID } from 'node:crypto';
import { prisma } from '../../db/prisma';
import { AuditService } from '../auditService';
import type { User } from '../../types';
import { CaseCore } from './core';
import {
  buildFamilyCalendarFeed,
  parseFamilyCalendarImport,
  type FamilyCalendarFeed,
  type FamilyCalendarScope,
} from '../familyCalendar/familyCalendarModel';

/**
 * Propojení osobní složky s Rodinným kalendářem a rituály.
 * Export i import smí jen majitel spisu — ani administrátor nesdílí
 * cizí termíny do rodinného kalendáře. Audit nese jen rozsah a počty,
 * nikdy názvy termínů.
 */
export class FamilyCalendarCase extends CaseCore {
  private static async ownCase(caseId: string, requestingUser: User) {
    const activeCase = await this.authorizeCaseAccess(caseId, requestingUser);
    const ownerId = activeCase.ownerId || (activeCase as any).userId;
    if (ownerId !== requestingUser.id) {
      throw new Error('Přístup odepřen: Rodinný kalendář může propojit jen majitel spisu.');
    }
    return activeCase;
  }

  public static async exportFamilyCalendar(
    caseId: string,
    requestingUser: User,
    scope: FamilyCalendarScope,
  ): Promise<FamilyCalendarFeed> {
    const activeCase = await this.ownCase(caseId, requestingUser);
    const feed = buildFamilyCalendarFeed(activeCase as any, scope);
    await AuditService.recordLog(
      'FAMILY_CALENDAR_EXPORTED',
      'ClientCase',
      `Export do Rodinného kalendáře: rozsah ${scope}, položek ${feed.items.length}`,
      requestingUser,
    );
    return feed;
  }

  public static async importFamilyCalendar(
    caseId: string,
    requestingUser: User,
    input: unknown,
  ): Promise<{ created: number; skippedDuplicates: number; total: number }> {
    const activeCase = await this.ownCase(caseId, requestingUser);
    if (!prisma) throw new Error('Databáze není dostupná.');

    const items = parseFamilyCalendarImport(input);
    if (!items.length) {
      throw new Error('V importu nejsou žádné platné termíny Rodinného kalendáře.');
    }

    const knownExternalIds = new Set<string>(
      ((activeCase as any).events || [])
        .map((e: any) => e.attachments?.familyCalendar?.externalId)
        .filter(Boolean),
    );

    let created = 0;
    let skippedDuplicates = 0;
    for (const item of items) {
      if (knownExternalIds.has(item.externalId)) {
        skippedDuplicates += 1;
        continue;
      }
      knownExternalIds.add(item.externalId);
      await prisma.caseEvent.create({
        data: {
          id: randomUUID(),
          caseId,
          createdBy: requestingUser.id,
          title: item.title,
          description: 'Importováno z Rodinného kalendáře a rituálů.',
          category: item.category,
          eventDate: new Date(item.startsAt),
          endDate: item.endsAt ? new Date(item.endsAt) : null,
          location: item.location || '',
          attachments: {
            familyCalendar: {
              externalId: item.externalId,
              sourceProject: 'rodinny-kalendar-a-ritualy',
              importedAt: new Date().toISOString(),
            },
          },
          sourceType: 'FAMILY_CALENDAR',
        },
      });
      created += 1;
    }

    await AuditService.recordLog(
      'FAMILY_CALENDAR_IMPORTED',
      'ClientCase',
      `Import z Rodinného kalendáře: vytvořeno ${created}, přeskočeno duplicit ${skippedDuplicates}`,
      requestingUser,
    );
    return { created, skippedDuplicates, total: items.length };
  }
}
