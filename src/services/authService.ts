import { prisma, isPrismaAvailable, isAuthFallbackAllowed } from '../db/prisma';
import { dbStore } from './dbStore';
import bcrypt from 'bcryptjs';
import { hash, verify } from '@node-rs/argon2';
import { User, UserRole } from '../types';
import { UserRoleType } from '@prisma/client';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { isOwnerIdentityEmail, ownerAccountEmail } from './secretVaultCrypto.ts';
import { generateAvatar, type AvatarGender } from '../utils/avatarGenerator.ts';
import { roleAtLeast } from '../config/rbac';
import { createSessionRecord } from './authTokenService';

// .env se musí načíst před kontrolou secretu, jinak by nastavení jen
// v .env souboru (bez env v shellu/Dockeru) server zabilo při importu.
dotenv.config();

// Dříve používaný známý fallback secret je veřejný z kódu — v produkci
// s ním server nesmí nastartovat, mimo produkci se nahradí náhodným.
const KNOWN_INSECURE_JWT_SECRET = 'dev3-insecure-fallback-jwt-secret-ai-studio-preview';
if (!process.env.JWT_SECRET || process.env.JWT_SECRET === KNOWN_INSECURE_JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('FATAL: JWT_SECRET chybí nebo má známou insecure hodnotu. Produkce bez silného secretu nestartuje.');
    process.exit(1);
  }
  process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
  console.warn('[Auth] JWT_SECRET není nastaven — používám náhodný efemérní secret jen pro tento běh (mimo produkci).');
}
const JWT_SECRET = process.env.JWT_SECRET;

export class AuthService {
  /**
   * Cleans sensitive security fields (passwords, TOTP secrets, backup codes)
   * before returning user objects across API endpoints.
   */
  static sanitizeUser(u: any): User {
    if (!u) return u;
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role as UserRole,
      status: u.status || 'ACTIVE',
      gender: u.gender || u.profile?.gender || null,
      hasChildrenInitial: u.hasChildrenInitial ?? u.profile?.hasChildrenInitial ?? false,
      totpEnabled: !!u.totpEnabled,
      avatar: u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(u.name || u.email || 'user')}`,
      createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : (u.createdAt || new Date().toISOString()),
      updatedAt: u.updatedAt instanceof Date ? u.updatedAt.toISOString() : (u.updatedAt || new Date().toISOString()),
      profile: u.profile,
    };
  }

  static generateToken(user: { id: string; role: string }, mfaVerified = false, sessionId?: string): string {
    const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'SUPER_ADMIN_OWNER' || user.role === 'SYSTEM_ADMIN';
    const expiresIn = isAdmin ? '2h' : '24h';
    return jwt.sign(
      {
        sub: user.id,
        role: user.role,
        mfaVerified,
        ...(sessionId ? { sid: sessionId } : {}),
      },
      JWT_SECRET,
      { algorithm: 'HS256', expiresIn }
    );
  }

  // Vydani prihlasovaciho JWT vazaneho na AuthSession zaznam. Middleware
  // zaznam overuje pri kazdem requestu, takze revokace (reset hesla,
  // logout, zmena 2FA) zneplatni i dosud platny JWT. Bez DB (in-memory
  // fallback mimo produkci) se vydava legacy token bez sid.
  static async issueSessionToken(user: { id: string; role: string }, mfaVerified = false, userAgent?: string): Promise<string> {
    if (!isPrismaAvailable()) {
      if (isAuthFallbackAllowed()) return AuthService.generateToken(user, mfaVerified);
      throw new Error('DATABASE_UNAVAILABLE');
    }
    const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'SUPER_ADMIN_OWNER' || user.role === 'SYSTEM_ADMIN';
    const session = await createSessionRecord(user.id, userAgent, (isAdmin ? 2 : 24) * 60 * 60 * 1000);
    return AuthService.generateToken(user, mfaVerified, session.id);
  }

  static generateMfaToken(userId: string): string {
    return jwt.sign(
      {
        sub: userId,
        type: 'mfa_pending',
        jti: crypto.randomUUID(),
      },
      JWT_SECRET,
      { algorithm: 'HS256', expiresIn: '5m' }
    );
  }

  static verifyMfaToken(mfaToken: string): { userId: string; jti?: string } | null {
    try {
      const decoded = jwt.verify(mfaToken, JWT_SECRET, { algorithms: ['HS256'] }) as any;
      if (decoded && decoded.type === 'mfa_pending' && decoded.sub) {
        return { userId: decoded.sub, jti: decoded.jti };
      }
      return null;
    } catch (err) {
      return null;
    }
  }

  static mfaTokenHash(mfaToken: string): string {
    return crypto.createHash('sha256').update(mfaToken).digest('hex');
  }

  /**
   * Vydá MFA token a uloží jeho hash k uživateli. Nové přihlášení tím
   * zneplatní předchozí token a úspěšné ověření token spotřebuje
   * (consumeMfaToken), takže nejde použít dvakrát.
   */
  static async issueMfaToken(userId: string): Promise<string> {
    const mfaToken = AuthService.generateMfaToken(userId);
    const data = {
      mfaPendingTokenHash: AuthService.mfaTokenHash(mfaToken),
      mfaPendingExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
    };
    if (isPrismaAvailable()) {
      await prisma.user.update({ where: { id: userId }, data: data as any });
    } else {
      const stored: any = dbStore.users.find((u: any) => u.id === userId);
      if (stored) Object.assign(stored, data);
    }
    return mfaToken;
  }

  /** Atomicky spotřebuje MFA token; false = už použitý, nahrazený nebo vypršelý. */
  static async consumeMfaToken(userId: string, mfaToken: string): Promise<boolean> {
    const hash = AuthService.mfaTokenHash(mfaToken);
    if (isPrismaAvailable()) {
      const result = await prisma.user.updateMany({
        where: {
          id: userId,
          mfaPendingTokenHash: hash,
          mfaPendingExpiresAt: { gt: new Date() },
        } as any,
        data: { mfaPendingTokenHash: null, mfaPendingExpiresAt: null } as any,
      });
      return result.count === 1;
    }
    const stored: any = dbStore.users.find((u: any) => u.id === userId);
    if (!stored || stored.mfaPendingTokenHash !== hash) return false;
    if (!stored.mfaPendingExpiresAt || new Date(stored.mfaPendingExpiresAt).getTime() <= Date.now()) return false;
    stored.mfaPendingTokenHash = null;
    stored.mfaPendingExpiresAt = null;
    return true;
  }

  /**
   * Ověří heslo proti uloženému hashi (Argon2, legacy bcrypt/PBKDF2).
   * Účet bez hesla (jen Google/Microsoft/passkey) heslem nikdy neprojde —
   * dřív libovolné heslo takový účet přihlásilo.
   */
  static async verifyPassword(user: { passwordHash?: string | null } | any, password: unknown): Promise<boolean> {
    if (!user?.passwordHash || typeof password !== 'string' || !password) return false;
    try {
      return await verify(user.passwordHash, password);
    } catch {
      try {
        return await bcrypt.compare(password, user.passwordHash);
      } catch {
        const pbkdf2Hash = crypto.pbkdf2Sync(password, 'tatovacesta_salt_2026', 1000, 64, 'sha512').toString('hex');
        const a = Buffer.from(user.passwordHash);
        const b = Buffer.from(pbkdf2Hash);
        return a.length === b.length && crypto.timingSafeEqual(a, b);
      }
    }
  }

  static async login(email: string, password?: string): Promise<{ token?: string; user?: User; mfaRequired?: boolean; mfaToken?: string } | null> {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      return null;
    }

    if (isPrismaAvailable()) {
      try {
        const loginEmail = isOwnerIdentityEmail(cleanEmail) ? ownerAccountEmail() : cleanEmail;
        const user = await prisma.user.findFirst({ where: { OR: [
          { email: { equals: loginEmail, mode: 'insensitive' } },
          { googleEmail: { equals: cleanEmail, mode: 'insensitive' } },
          { microsoftEmail: { equals: cleanEmail, mode: 'insensitive' } },
        ] } });

        if (!user) {
          console.log("[AUTH ERROR] Uživatel nenalezen:", cleanEmail);
          return null;
        }

        if (user.status === 'SUSPENDED' || user.status === 'BANNED') {
          throw new Error('Účet je pozastaven.');
        }

        {
          const isMatch = await AuthService.verifyPassword(user, password);
          if (!isMatch) {
            return null;
          }

          // If matched using legacy hash (bcrypt or PBKDF2), transparently upgrade hash to Argon2id
          if (user.passwordHash && !user.passwordHash.startsWith('$argon2id$')) {
            try {
              const upgradedHash = await hash(password);
              await prisma.user.update({
                where: { id: user.id },
                data: { passwordHash: upgradedHash },
              });
              console.log("[AUTH INFO] Upgraded user password hash to Argon2id for:", cleanEmail);
            } catch (upgradeErr) {
              console.warn('[AUTH WARN] Failed to upgrade password hash to Argon2id:', upgradeErr);
            }
          }
        }

        // Record Audit Log
        await prisma.auditLog.create({
          data: {
            userId: user.id,
            userEmail: user.email,
            action: 'USER_LOGIN',
            module: 'AUTH',
            details: `Uživatel ${user.email} se přihlásil do systému.`,
          },
        });

        console.log("[AUTH OK] Přihlášen uživatel:", cleanEmail);

        // If 2FA is enabled, do NOT issue session JWT yet! Issue short-lived mfaToken instead.
        if (user.totpEnabled) {
          const mfaToken = await AuthService.issueMfaToken(user.id);
          return { mfaRequired: true, mfaToken, user: AuthService.sanitizeUser(user) };
        }

        const token = await AuthService.issueSessionToken(user, false);
        return { token, user: AuthService.sanitizeUser(user) };
      } catch (err: any) {
        if (err.message === 'Účet je pozastaven.') throw err;
        console.error('[Prisma Auth Error] Database error during login:', err);
        // Fail securely when DB error occurs (P0-16: DB unavailable -> 503/error, NOT fallback user login success)
        throw new Error('DATABASE_UNAVAILABLE');
      }
    }

    // Fallback in-memory jen v explicitnim dev rezimu bez DB; vypadek
    // nakonfigurovane DB je fail-closed (P0), ne prihlaseni ze seed dat.
    if (!isAuthFallbackAllowed()) throw new Error('DATABASE_UNAVAILABLE');
    let user = dbStore.users.find((u:any) => u.email.toLowerCase() === (isOwnerIdentityEmail(cleanEmail) ? ownerAccountEmail() : cleanEmail) || (u.googleEmail||'').toLowerCase()===cleanEmail || (u.microsoftEmail||'').toLowerCase()===cleanEmail);
    if (!user) return null;

    if (user.status === 'SUSPENDED' || user.status === 'BANNED') {
      throw new Error('Účet je pozastaven.');
    }
    if (!(await AuthService.verifyPassword(user, password))) {
      return null;
    }

    dbStore.logAudit('USER_LOGIN', 'AUTH', `Uživatel ${user.email} se přihlásil do systému.`, user);

    if (user.totpEnabled) {
      const mfaToken = await AuthService.issueMfaToken(user.id);
      return { mfaRequired: true, mfaToken, user: AuthService.sanitizeUser(user) };
    }

    const token = await AuthService.issueSessionToken(user, false);
    return { token, user: AuthService.sanitizeUser(user) };
  }

  static async register(
    name: string,
    email: string,
    password?: string,
    profileData?: {
      firstName?: string;
      lastName?: string;
      birthDate?: string;
      gender?: string;
      hasChildrenInitial?: boolean;
      phone?: string;
      address?: string;
      city?: string;
      postalCode?: string;
      autoFillDocs?: boolean;
    },
    childrenData?: Array<{ name?: string; firstName?: string; lastName?: string; birthDate?: string; isStudying?: boolean; notes?: string }>,
    gender?: string,
    hasChildrenInitial?: boolean
  ): Promise<{ token: string; user: User }> {
    const cleanEmail = (email || '').trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      throw new Error('Zadejte platnou e-mailovou adresu.');
    }

    if (!password || password.length < 6) {
      throw new Error('Heslo musí mít minimálně 6 znaků.');
    }

    if (profileData?.phone) {
      const phoneClean = profileData.phone.replace(/\s+/g, '');
      const phoneRegex = /^(\+?[0-9]{9,15})$/;
      if (!phoneRegex.test(phoneClean)) {
        throw new Error('Zadejte platné telefonní číslo (např. +420777123456).');
      }
    }

    if (profileData?.postalCode) {
      const pscClean = profileData.postalCode.replace(/\s+/g, '');
      if (!/^[0-9]{5}$/.test(pscClean)) {
        throw new Error('PSČ musí obsahovat 5 číslic (např. 11000).');
      }
    }

    const userRole: UserRoleType = 'USER';
    const passwordHash = await hash(password);
    const displayName = (name || '').trim() || (profileData?.firstName ? `${profileData.firstName} ${profileData.lastName || ''}`.trim() : cleanEmail.split('@')[0]);

    const finalGender = gender || profileData?.gender || 'MALE';
    const avatarGender: AvatarGender = finalGender === 'MALE' || finalGender === 'FEMALE' ? finalGender : '';
    const finalHasChildren = hasChildrenInitial ?? profileData?.hasChildrenInitial ?? (Array.isArray(childrenData) && childrenData.length > 0);

    if (isPrismaAvailable()) {
      try {
        const existing = isOwnerIdentityEmail(cleanEmail) ? true : await prisma.user.findFirst({ where: { OR: [{email:{equals:cleanEmail,mode:'insensitive'}},{googleEmail:{equals:cleanEmail,mode:'insensitive'}},{microsoftEmail:{equals:cleanEmail,mode:'insensitive'}}] } });
        if (existing) {
          throw new Error('Uživatel s tímto e-mailem již existuje.');
        }

        const newUser = await prisma.user.create({
          data: {
            name: displayName,
            email: cleanEmail,
            passwordHash,
            gender: finalGender,
            hasChildrenInitial: finalHasChildren,
            role: userRole,
            avatar: generateAvatar(avatarGender, displayName),
          },
        });

        await (prisma as any).userProfile.create({
          data: {
            userId: newUser.id,
            firstName: profileData?.firstName || null,
            lastName: profileData?.lastName || null,
            birthDate: profileData?.birthDate || null,
            gender: finalGender,
            hasChildrenInitial: finalHasChildren,
            phone: profileData?.phone || null,
            address: profileData?.address || null,
            city: profileData?.city || null,
            postalCode: profileData?.postalCode || null,
            autoFillDocs: profileData?.autoFillDocs ?? true,
          },
        });

        if (Array.isArray(childrenData) && childrenData.length > 0) {
          for (const child of childrenData) {
            if (child.name || child.firstName) {
              const fullName = child.name || `${child.firstName || ''} ${child.lastName || ''}`.trim();
              await (prisma as any).userChild.create({
                data: {
                  userId: newUser.id,
                  name: fullName,
                  firstName: child.firstName || null,
                  lastName: child.lastName || null,
                  birthDate: child.birthDate || null,
                  isStudying: child.isStudying ?? false,
                  notes: child.notes || null,
                },
              });
            }
          }
        }

        await prisma.auditLog.create({
          data: {
            userId: newUser.id,
            userEmail: newUser.email,
            action: 'USER_REGISTER',
            module: 'AUTH',
            details: `Úspěšně dokončena nová registrace uživatele.`,
          },
        });

        const token = await AuthService.issueSessionToken(newUser, false);
        return { token, user: AuthService.sanitizeUser(newUser) };
      } catch (err: any) {
        if (err.message?.includes('existuje') || err.message?.includes('heslo') || err.message?.includes('e-mail') || err.message?.includes('telefonní') || err.message?.includes('PSČ')) {
          throw err;
        }
        console.error('Prisma register error:', err);
        throw new Error('DATABASE_UNAVAILABLE');
      }
    }

    if (!isAuthFallbackAllowed()) throw new Error('DATABASE_UNAVAILABLE');
    const existing = dbStore.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error('Uživatel s tímto e-mailem již existuje.');
    }

    const newUser: User = {
      id: 'usr-' + Date.now(),
      email: cleanEmail,
      name: displayName,
      role: 'USER',
      gender: finalGender,
      hasChildrenInitial: finalHasChildren,
      avatar: generateAvatar(avatarGender, displayName),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dbStore.users.push(newUser);
    dbStore.logAudit('USER_REGISTER', 'AUTH', `Registrován nový uživatel.`, newUser);

    const token = await AuthService.issueSessionToken(newUser, false);
    return { token, user: AuthService.sanitizeUser(newUser) };
  }

  static async getUsers(): Promise<User[]> {
    if (isPrismaAvailable()) {
      try {
        const users = await prisma.user.findMany({
          orderBy: { createdAt: 'desc' },
        });
        return users.map((u) => AuthService.sanitizeUser(u));
      } catch (err) {
        console.error('Prisma getUsers error:', err);
        throw new Error('DATABASE_UNAVAILABLE');
      }
    }
    if (!isAuthFallbackAllowed()) throw new Error('DATABASE_UNAVAILABLE');
    return dbStore.users.map((u) => AuthService.sanitizeUser(u));
  }

  static async getUserById(id: string): Promise<User | null> {
    if (isPrismaAvailable()) {
      try {
        const u = await prisma.user.findUnique({ where: { id } });
        if (u) {
          return AuthService.sanitizeUser(u);
        }
        return null;
      } catch (err) {
        // Vypadek DB nesmi uzivatele ozivit z in-memory seed dat.
        if (!isAuthFallbackAllowed()) return null;
        console.warn('[getUserById] Prisma query failed, falling back to dbStore');
      }
    }
    if (!isAuthFallbackAllowed()) return null;
    const found = dbStore.users.find((u) => u.id === id);
    return found ? AuthService.sanitizeUser(found) : null;
  }

  static async updateUserRole(userId: string, newRole: UserRole, adminUser?: User | null): Promise<User> {
    // RBAC Guard
    if (!adminUser) {
      throw new Error('Přístup odepřen: Chybí identifikace administrátora.');
    }

    if (adminUser.role !== 'ADMIN' && adminUser.role !== 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN_OWNER') {
      throw new Error('Přístup odepřen: Nedostatečné oprávnění.');
    }

    // Only SUPER_ADMIN can assign SUPER_ADMIN role
    if (newRole === 'SUPER_ADMIN_OWNER') {
      throw new Error('Přístup odepřen: Roli majitele nelze udělit přes API.');
    }
    if (newRole === 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN_OWNER') {
      throw new Error('Přístup odepřen: Pouze SUPER_ADMIN může udělit roli SUPER_ADMIN.');
    }

    if (isPrismaAvailable()) {
      try {
        const target = await prisma.user.findUnique({ where: { id: userId } });
        if (!target) throw new Error('Uživatel nenalezen');

        // Roli majitele nelze přes API snížit ani změnit, ani SUPER_ADMINem.
        if (target.role === 'SUPER_ADMIN_OWNER') {
          throw new Error('Přístup odepřen: Roli majitele nelze změnit přes API.');
        }
        // ADMIN cannot modify a SUPER_ADMIN
        if (target.role === 'SUPER_ADMIN' && !roleAtLeast(adminUser.role, 'SUPER_ADMIN')) {
          throw new Error('Přístup odepřen: Administrátor nemůže upravovat účet SUPER_ADMIN.');
        }

        if (target.role === 'SUPER_ADMIN' && newRole !== 'SUPER_ADMIN') {
          const superAdminCount = await prisma.user.count({ where: { role: 'SUPER_ADMIN' } });
          if (superAdminCount <= 1) {
            throw new Error('Nelze odebrat roli poslednímu SUPER_ADMIN.');
          }
        }

        const updated = await prisma.user.update({
          where: { id: userId },
          data: { role: newRole as UserRoleType },
        });

        await prisma.auditLog.create({
          data: {
            userId: adminUser.id,
            userEmail: adminUser.email,
            action: 'ROLE_CHANGE',
            module: 'RBAC',
            details: `Změna role uživatele ${updated.email} na ${newRole}.`,
          },
        });

        return AuthService.sanitizeUser(updated);
      } catch (err: any) {
        if (err.message?.includes('Přístup') || err.message?.includes('nenalezen')) throw err;
        console.error('Prisma updateUserRole error:', err);
        throw new Error('DATABASE_UNAVAILABLE');
      }
    }

    const user = dbStore.users.find((u) => u.id === userId);
    if (!user) throw new Error('Uživatel nenalezen');

    if (user.role === 'SUPER_ADMIN_OWNER') {
      throw new Error('Přístup odepřen: Roli majitele nelze změnit přes API.');
    }
    if (user.role === 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN_OWNER') {
      throw new Error('Přístup odepřen: Administrátor nemůže upravovat účet SUPER_ADMIN.');
    }

    const oldRole = user.role;
    user.role = newRole;
    user.updatedAt = new Date().toISOString();

    dbStore.logAudit('ROLE_CHANGE', 'RBAC', `Změna role uživatele ${user.email} z ${oldRole} na ${newRole}.`, adminUser);
    return AuthService.sanitizeUser(user);
  }

  static async getRoles() {
    if (isPrismaAvailable()) {
      try {
        return await prisma.role.findMany({
          include: { rolePermissions: { include: { permission: true } } },
        });
      } catch (err) {
        console.warn('Prisma getRoles error:', err);
      }
    }
    return [
      { key: 'SUPER_ADMIN', name: 'Super Admin', description: 'Plný systémový přístup do všech vrstev' },
      { key: 'ADMIN', name: 'Administrátor', description: 'Správa obsahu, uživatelů a nastavení' },
      { key: 'MODERATOR', name: 'Moderátor', description: 'Moderace příspěvků a poradny' },
      { key: 'VOLUNTEER', name: 'Dobrovolník', description: 'Mentoring a pomoc tátům' },
      { key: 'USER', name: 'Uživatel', description: 'Běžný registrovaný uživatel' },
    ];
  }

  static async getPermissions() {
    if (isPrismaAvailable()) {
      try {
        return await prisma.permission.findMany({ orderBy: { category: 'asc' } });
      } catch (err) {
        console.warn('Prisma getPermissions error:', err);
      }
    }
    return [
      { key: 'cms:manage', name: 'Správa CMS', category: 'CMS' },
      { key: 'user:manage', name: 'Správa uživatelů', category: 'AUTH' },
      { key: 'theme:manage', name: 'Správa témat', category: 'THEME' },
      { key: 'module:manage', name: 'Správa modulů', category: 'MODULE' },
      { key: 'compliance:manage', name: 'Správa compliance', category: 'COMPLIANCE' },
      { key: 'system:config', name: 'Konfigurace systému', category: 'SYSTEM' },
    ];
  }

  static async updateUser(userId: string, data: Partial<User>, adminUser?: User | null): Promise<User> {
    if (!adminUser) {
      throw new Error('Přístup odepřen: Chybí identifikace administrátora.');
    }

    if (adminUser.role !== 'ADMIN' && adminUser.role !== 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN_OWNER') {
      throw new Error('Přístup odepřen: Nedostatečné oprávnění.');
    }

    if (data.role === 'SUPER_ADMIN_OWNER') {
        throw new Error('Přístup odepřen: Roli majitele nelze udělit přes API.');
      }
      if (data.role === 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN_OWNER') {
      throw new Error('Přístup odepřen: Pouze SUPER_ADMIN může udělit roli SUPER_ADMIN.');
    }

    if (isPrismaAvailable()) {
      try {
        const target = await prisma.user.findUnique({ where: { id: userId } });
        if (!target) throw new Error('Uživatel nenalezen');

        if ((target.role === 'SUPER_ADMIN' || target.role === 'SUPER_ADMIN_OWNER') && adminUser.role !== 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN_OWNER') {
          throw new Error('Přístup odepřen: Administrátor nemůže upravovat účet SUPER_ADMIN.');
        }

        const updateData: any = {};
        if (data.name !== undefined) updateData.name = data.name;
        if (data.email !== undefined) updateData.email = data.email.toLowerCase();
        if (data.role !== undefined) updateData.role = data.role as UserRoleType;

        const updated = await prisma.user.update({
          where: { id: userId },
          data: updateData,
        });

        await prisma.auditLog.create({
          data: {
            userId: adminUser.id,
            userEmail: adminUser.email,
            action: 'USER_UPDATE',
            module: 'RBAC',
            details: `Aktualizace údajů uživatele ${updated.email}.`,
          },
        });

        return AuthService.sanitizeUser(updated);
      } catch (err: any) {
        if (err.message?.includes('Přístup') || err.message?.includes('nenalezen')) throw err;
        console.error('Prisma updateUser error:', err);
        throw new Error('DATABASE_UNAVAILABLE');
      }
    }

    const user = dbStore.users.find((u) => u.id === userId);
    if (!user) throw new Error('Uživatel nenalezen');

    if (user.role === 'SUPER_ADMIN_OWNER') {
      throw new Error('Přístup odepřen: Roli majitele nelze změnit přes API.');
    }
    if (user.role === 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN_OWNER') {
      throw new Error('Přístup odepřen: Administrátor nemůže upravovat účet SUPER_ADMIN.');
    }

    if (data.name !== undefined) user.name = data.name;
    if (data.email !== undefined) user.email = data.email.toLowerCase();
    if (data.role !== undefined) user.role = data.role;
    user.updatedAt = new Date().toISOString();

    dbStore.logAudit('USER_UPDATE', 'RBAC', `Aktualizace údajů uživatele ${user.email}.`, adminUser);
    return AuthService.sanitizeUser(user);
  }

  static async deleteUser(userId: string, adminUser?: User | null): Promise<boolean> {
    if (!adminUser || !roleAtLeast(adminUser.role, 'ADMIN')) {
      throw new Error('Přístup odepřen.');
    }

    if (userId === adminUser.id) {
      throw new Error('Uživatel nemůže smazat sám sebe.');
    }

    if (isPrismaAvailable()) {
      try {
        const target = await prisma.user.findUnique({ where: { id: userId } });
        if (!target) throw new Error('Uživatel nenalezen');

        if (target.role === 'SUPER_ADMIN_OWNER') {
          throw new Error('Přístup odepřen: Účet majitele nelze smazat přes API.');
        }
        if (target.role === 'SUPER_ADMIN' && !roleAtLeast(adminUser.role, 'SUPER_ADMIN')) {
          throw new Error('Přístup odepřen: Administrátor nemůže smazat účet SUPER_ADMIN.');
        }

        if (target.role === 'SUPER_ADMIN') {
          const superAdminCount = await prisma.user.count({ where: { role: 'SUPER_ADMIN' } });
          if (superAdminCount <= 1) {
            throw new Error('Nelze smazat posledního SUPER_ADMIN.');
          }
        }

        await prisma.user.delete({
          where: { id: userId },
        });

        await prisma.auditLog.create({
          data: {
            userId: adminUser.id,
            userEmail: adminUser.email,
            action: 'USER_DELETE',
            module: 'RBAC',
            details: `Smazání uživatele s ID ${userId}.`,
          },
        });

        return true;
      } catch (err: any) {
        if (err.message?.includes('Přístup') || err.message?.includes('smazat') || err.message?.includes('nenalezen')) throw err;
        console.error('Prisma deleteUser error:', err);
        throw new Error('DATABASE_UNAVAILABLE');
      }
    }

    const idx = dbStore.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('Uživatel nenalezen');

    if (dbStore.users[idx].role === 'SUPER_ADMIN_OWNER') {
      throw new Error('Přístup odepřen: Účet majitele nelze smazat přes API.');
    }
    if (dbStore.users[idx].role === 'SUPER_ADMIN' && !roleAtLeast(adminUser.role, 'SUPER_ADMIN')) {
      throw new Error('Přístup odepřen: Administrátor nemůže smazat účet SUPER_ADMIN.');
    }

    if (dbStore.users[idx].role === 'SUPER_ADMIN' && dbStore.users.filter((u) => u.role === 'SUPER_ADMIN').length <= 1) {
      throw new Error('Nelze smazat posledního SUPER_ADMIN.');
    }

    dbStore.users.splice(idx, 1);
    dbStore.logAudit('USER_DELETE', 'RBAC', `Smazání uživatele s ID ${userId}.`, adminUser);
    return true;
  }

  static async adminResetPassword(userId: string, adminUser: User): Promise<string> {
    if (!adminUser || (adminUser.role !== 'ADMIN' && adminUser.role !== 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN_OWNER')) {
      throw new Error('Přístup odepřen.');
    }

    if (isPrismaAvailable()) {
      const target = await prisma.user.findUnique({ where: { id: userId } });
      if (!target) throw new Error('Uživatel nenalezen');

      if ((target.role === 'SUPER_ADMIN' || target.role === 'SUPER_ADMIN_OWNER') && adminUser.role !== 'SUPER_ADMIN' && adminUser.role !== 'SUPER_ADMIN_OWNER') {
        throw new Error('Přístup odepřen: Administrátor nemůže resetovat heslo účtu SUPER_ADMIN.');
      }
    }

    // Kryptograficky bezpečné generování hesla o délce 12 znaků
    const newPassword = crypto.randomBytes(12).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
    const passwordHash = await hash(newPassword);

    if (isPrismaAvailable()) {
      try {
        await prisma.user.update({
          where: { id: userId },
          data: { passwordHash },
        });

        await prisma.auditLog.create({
          data: {
            userId: adminUser.id,
            userEmail: adminUser.email,
            action: 'PASSWORD_RESET',
            module: 'RBAC',
            details: `Administrátorský reset hesla pro uživatele ${userId}.`,
          },
        });
      } catch (err) {
        console.error('Prisma resetPassword error:', err);
        throw new Error('Chyba při resetu hesla v databázi.');
      }
    } else {
      const user = dbStore.users.find((u) => u.id === userId);
      if (!user) throw new Error('Uživatel nenalezen');
      (user as any).passwordHash = passwordHash;
      dbStore.logAudit('PASSWORD_RESET', 'RBAC', `Administrátorský reset hesla pro uživatele ${userId}.`, adminUser);
    }

    return newPassword;
  }

  static hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
    // Centrální hierarchie z config/rbac (majitel nad SUPER_ADMIN,
    // neznámá role/požadavek fail-closed).
    return roleAtLeast(userRole, requiredRole);
  }
}
