import { prisma } from '../db/prisma';
import { dbStore } from './dbStore';
import { hashPassword } from './seedService';
import { User, UserCase, UserChild, UserCalendarEvent, UserNote, UserDocument, UserRole, UserProfile } from '../types';

import { UserDataService } from './userDataService';

export async function getChildrenImpl(targetUserId: string, requestingUser: User): Promise<UserChild[]> {
  if (!UserDataService.isOwnerOrAdmin(targetUserId, requestingUser)) {
    throw new Error('Přístup odepřen: Nemáte oprávnění zobrazit děti jiného uživatele.');
  }

  if (prisma) {
    try {
      const children = await (prisma as any).userChild.findMany({
        where: { userId: targetUserId },
        orderBy: { createdAt: 'desc' },
      });
      return children.map((c: any) => ({
        id: c.id,
        userId: c.userId,
        name: c.name,
        firstName: c.firstName || undefined,
        lastName: c.lastName || undefined,
        birthDate: c.birthDate || undefined,
        isStudying: c.isStudying ?? false,
        notes: c.notes || undefined,
        createdAt: new Date(c.createdAt).toISOString(),
        updatedAt: new Date(c.updatedAt).toISOString(),
      }));
    } catch (err) {
      console.warn('Prisma getChildren error, falling back:', err);
    }
  }

  return dbStore.userChildren.filter((c) => c.userId === targetUserId);
}


export async function createChildImpl(
  requestingUser: User,
  data: { userId?: string; name?: string; firstName?: string; lastName?: string; birthDate?: string; isStudying?: boolean; notes?: string }
): Promise<UserChild> {
  const userId = data.userId || requestingUser.id;
  if (!UserDataService.isOwnerOrAdmin(userId, requestingUser)) {
    throw new Error('Přístup odepřen: Nemáte oprávnění vkládat dítě pro jiného uživatele.');
  }

  const fullName = data.name || `${data.firstName || ''} ${data.lastName || ''}`.trim() || 'Dítě';

  if (prisma) {
    try {
      const created = await (prisma as any).userChild.create({
        data: {
          userId,
          name: fullName,
          firstName: data.firstName || null,
          lastName: data.lastName || null,
          birthDate: data.birthDate || null,
          isStudying: data.isStudying ?? false,
          notes: data.notes || null,
        },
      });

      // Non-PII Audit
      await (prisma as any).auditLog.create({
        data: {
          userId: requestingUser.id,
          userEmail: requestingUser.email,
          action: 'CHILD_ADD',
          module: 'USER_ACCOUNT',
          details: `Přidán nový záznam dítěte.`,
        },
      });

      return {
        id: created.id,
        userId: created.userId,
        name: created.name,
        firstName: created.firstName || undefined,
        lastName: created.lastName || undefined,
        birthDate: created.birthDate || undefined,
        isStudying: created.isStudying ?? false,
        notes: created.notes || undefined,
        createdAt: new Date(created.createdAt).toISOString(),
        updatedAt: new Date(created.updatedAt).toISOString(),
      };
    } catch (err) {
      console.warn('Prisma createChild error, falling back:', err);
    }
  }

  const newChild: UserChild = {
    id: 'child-' + Date.now(),
    userId,
    name: fullName,
    firstName: data.firstName,
    lastName: data.lastName,
    birthDate: data.birthDate,
    isStudying: data.isStudying ?? false,
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  dbStore.userChildren.unshift(newChild);
  dbStore.logAudit('CHILD_ADD', 'USER_ACCOUNT', `Přidán nový záznam dítěte.`, requestingUser);
  return newChild;
}


export async function updateChildImpl(
  requestingUser: User,
  childId: string,
  data: { name?: string; firstName?: string; lastName?: string; birthDate?: string; isStudying?: boolean; notes?: string }
): Promise<UserChild> {
  if (prisma) {
    try {
      const existing = await (prisma as any).userChild.findUnique({ where: { id: childId } });
      if (!existing) throw new Error('Záznam dítěte nenalezen.');
      if (!UserDataService.isOwnerOrAdmin(existing.userId, requestingUser)) {
        throw new Error('Přístup odepřen.');
      }

      const fullName = data.name || (data.firstName ? `${data.firstName} ${data.lastName || ''}`.trim() : existing.name);

      const updated = await (prisma as any).userChild.update({
        where: { id: childId },
        data: {
          name: fullName,
          ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
          ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
          ...(data.birthDate !== undefined ? { birthDate: data.birthDate } : {}),
          ...(data.isStudying !== undefined ? { isStudying: data.isStudying } : {}),
          ...(data.notes !== undefined ? { notes: data.notes } : {}),
        },
      });

      await (prisma as any).auditLog.create({
        data: {
          userId: requestingUser.id,
          userEmail: requestingUser.email,
          action: 'CHILD_UPDATE',
          module: 'USER_ACCOUNT',
          details: `Aktualizován záznam dítěte.`,
        },
      });

      return {
        id: updated.id,
        userId: updated.userId,
        name: updated.name,
        firstName: updated.firstName || undefined,
        lastName: updated.lastName || undefined,
        birthDate: updated.birthDate || undefined,
        notes: updated.notes || undefined,
        createdAt: new Date(updated.createdAt).toISOString(),
        updatedAt: new Date(updated.updatedAt).toISOString(),
      };
    } catch (err: any) {
      if (err.message?.includes('Přístup') || err.message?.includes('nenalezen')) throw err;
      console.warn('Prisma updateChild error, falling back:', err);
    }
  }

  const idx = dbStore.userChildren.findIndex((c) => c.id === childId);
  if (idx === -1) throw new Error('Záznam dítěte nenalezen.');
  const child = dbStore.userChildren[idx];
  if (!UserDataService.isOwnerOrAdmin(child.userId, requestingUser)) throw new Error('Přístup odepřen.');

  if (data.name) child.name = data.name;
  if (data.firstName !== undefined) child.firstName = data.firstName;
  if (data.lastName !== undefined) child.lastName = data.lastName;
  if (data.birthDate !== undefined) child.birthDate = data.birthDate;
  if (data.notes !== undefined) child.notes = data.notes;
  child.updatedAt = new Date().toISOString();

  dbStore.logAudit('CHILD_UPDATE', 'USER_ACCOUNT', `Aktualizován záznam dítěte.`, requestingUser);
  return child;
}


export async function deleteChildImpl(requestingUser: User, childId: string): Promise<boolean> {
  if (prisma) {
    try {
      const existing = await (prisma as any).userChild.findUnique({ where: { id: childId } });
      if (!existing) throw new Error('Záznam dítěte nenalezen.');
      if (!UserDataService.isOwnerOrAdmin(existing.userId, requestingUser)) {
        throw new Error('Přístup odepřen.');
      }

      await (prisma as any).userChild.delete({ where: { id: childId } });

      await (prisma as any).auditLog.create({
        data: {
          userId: requestingUser.id,
          userEmail: requestingUser.email,
          action: 'CHILD_DELETE',
          module: 'USER_ACCOUNT',
          details: `Smazán záznam dítěte.`,
        },
      });

      return true;
    } catch (err: any) {
      if (err.message?.includes('Přístup') || err.message?.includes('nenalezen')) throw err;
      console.warn('Prisma deleteChild error, falling back:', err);
    }
  }

  const idx = dbStore.userChildren.findIndex((c) => c.id === childId);
  if (idx === -1) throw new Error('Záznam dítěte nenalezen.');
  const child = dbStore.userChildren[idx];
  if (!UserDataService.isOwnerOrAdmin(child.userId, requestingUser)) throw new Error('Přístup odepřen.');

  dbStore.userChildren.splice(idx, 1);
  dbStore.logAudit('CHILD_DELETE', 'USER_ACCOUNT', `Smazán záznam dítěte.`, requestingUser);
  return true;
}

// --- DOCUMENT PRE-FILLING ENGINE ---

