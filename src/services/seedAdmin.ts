import { prisma, isPrismaAvailable } from '../db/prisma.ts';
import crypto from 'crypto';
import { hash as argonHash } from '@node-rs/argon2';

export async function hashPassword(password: string): Promise<string> {
  return await argonHash(password, {
    memoryCost: 19456,
    timeCost: 2,
    outputLen: 32,
    parallelism: 1,
  });
}

export async function ensureSuperAdminAccount(): Promise<{ action: 'created' | 'updated' | 'skipped' | 'error'; email: string; details: string }> {
  const targetEmail = (process.env.ADMIN_INITIAL_EMAIL || process.env.SUPERADMIN_EMAIL || '').trim();
  const initialPassword = (process.env.ADMIN_INITIAL_PASSWORD || '').trim();

  if (!targetEmail) {
    const warning = `ADMIN_INITIAL_EMAIL ani SUPERADMIN_EMAIL není v env nastaveno. Bootstrap super admin účtu nebyl proveden.`;
    console.log(`[Admin Seed] ${warning}`);
    return { action: 'skipped', email: '', details: warning };
  }

  if (!prisma || !isPrismaAvailable()) {
    return { action: 'skipped', email: targetEmail, details: 'Prisma klient není k dispozici.' };
  }

  try {
    // 1. Ensure Roles exist in DB so FK constraints work
    const rolesData = [
      { key: 'SUPER_ADMIN', name: 'Super Admin', description: 'Plný systémový přístup do všech vrstev (P0)', requiresMfa: true },
      { key: 'SYSTEM_ADMIN', name: 'System Admin', description: 'Správa systému a technické logy (P1)', requiresMfa: true },
      { key: 'CONTENT_MANAGER', name: 'Content Manager', description: 'Správa článků, navigace a CMS obsahu (P2)', requiresMfa: true },
      { key: 'LEGAL_EDITOR', name: 'Legal Editor', description: 'Úprava a verzování právních dokumentů (P2)', requiresMfa: true },
      { key: 'MODERATOR', name: 'Moderátor', description: 'Moderace příspěvků a poradny (P2)', requiresMfa: true },
      { key: 'VERIFIED_CONTRIBUTOR', name: 'Verified Contributor', description: 'Ověřený přispěvatel komunitního obsahu (P3)', requiresMfa: false },
      { key: 'REGISTERED_USER', name: 'Registered User', description: 'Běžný registrovaný uživatel (P4)', requiresMfa: false },
      { key: 'VERIFIED_USER', name: 'Verified User', description: 'Ověřený registrovaný uživatel (P4)', requiresMfa: false },
      { key: 'ADMIN', name: 'Administrátor', description: 'Správa obsahu, uživatelů a nastavení', requiresMfa: true },
      { key: 'VOLUNTEER', name: 'Dobrovolník', description: 'Mentoring a pomoc tátům', requiresMfa: false },
      { key: 'USER', name: 'Uživatel', description: 'Běžný registrovaný uživatel', requiresMfa: false },
    ];
    for (const r of rolesData) {
      await prisma.role.upsert({
        where: { key: r.key },
        update: { requiresMfa: r.requiresMfa, name: r.name, description: r.description },
        create: r,
      });
    }

    // Check if ANY super admin user already exists
    const existingSuperAdmin = await prisma.user.findFirst({
      where: {
        OR: [
          { role: 'SUPER_ADMIN' },
          { email: targetEmail },
        ]
      },
    });

    // If super admin exists, DO NOT overwrite password or reset 2FA upon restart.
    if (existingSuperAdmin) {
      let roleUpdated = false;

      // Ensure role is set to SUPER_ADMIN if email matched
      if (existingSuperAdmin.role !== 'SUPER_ADMIN') {
        await prisma.user.update({
          where: { id: existingSuperAdmin.id },
          data: { role: 'SUPER_ADMIN' },
        });
        roleUpdated = true;
      }

      // Ensure UserRole relation exists
      const superAdminRole = await prisma.role.findUnique({ where: { key: 'SUPER_ADMIN' } });
      if (superAdminRole) {
        await prisma.userRole.upsert({
          where: { userId_roleId: { userId: existingSuperAdmin.id, roleId: superAdminRole.id } },
          update: {},
          create: { userId: existingSuperAdmin.id, roleId: superAdminRole.id },
        });
      }

      const msg = `Super admin účet (${existingSuperAdmin.email}) již existuje. Heslo a 2FA zachovány bez úprav. (Role aktualizována: ${roleUpdated ? 'ano' : 'ne'}).`;
      console.log(`[Admin Seed] ${msg}`);
      return { action: 'updated', email: existingSuperAdmin.email, details: msg };
    } else {
      // User does NOT exist yet - bootstrap only if ADMIN_INITIAL_PASSWORD is explicitly set
      if (!initialPassword || initialPassword.trim().length === 0) {
        const warning = `Super admin neexistuje a ADMIN_INITIAL_PASSWORD není v env nastaveno. Účet nebyl vytvořen.`;
        console.warn(`[Admin Seed] ${warning}`);
        return { action: 'skipped', email: targetEmail, details: warning };
      }

      const passwordHash = await hashPassword(initialPassword.trim());
      const newUserId = `usr-superadmin-${crypto.randomUUID()}`;
      const newUser = await prisma.user.create({
        data: {
          id: newUserId,
          email: targetEmail,
          name: 'Super Admin',
          role: 'SUPER_ADMIN',
          passwordHash,
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=SuperAdmin',
        },
      });

      // Link UserRole mapping table
      const superAdminRole = await prisma.role.findUnique({ where: { key: 'SUPER_ADMIN' } });
      if (superAdminRole) {
        await prisma.userRole.create({
          data: { userId: newUser.id, roleId: superAdminRole.id },
        });
      }

      // Create UserProfile
      try {
        await (prisma as any).userProfile.create({
          data: {
            userId: newUser.id,
            firstName: 'Super',
            lastName: 'Admin',
            autoFillDocs: true,
          },
        });
      } catch (pErr) {
        // profile already exists or optional
      }

      // Audit log
      await prisma.auditLog.create({
        data: {
          userId: newUser.id,
          userEmail: newUser.email,
          action: 'SUPERADMIN_INITIALIZED',
          module: 'AUTH',
          details: `Vytvořen nový SUPER_ADMIN účet ${targetEmail} přes inicializaci.`,
        },
      });

      const msg = `Úspěšně vytvořen nový SUPER_ADMIN účet ${targetEmail} v databázi.`;
      console.log(`[Admin Seed] ${msg}`);
      return { action: 'created', email: targetEmail, details: msg };
    }
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    const errorCode = err?.code || '';
    const isConnError = 
      errorCode === 'EAI_AGAIN' ||
      errorCode === 'ENOTFOUND' ||
      errorCode === 'ECONNREFUSED' ||
      errorCode === 'P1001' ||
      errorMsg.includes('getaddrinfo') ||
      errorMsg.includes("Can't reach database server") ||
      errorMsg.includes('connection failed') ||
      errorMsg.includes('unreachable') ||
      errorMsg.includes('timeout');

    if (isConnError) {
      console.info(`[Admin Seed Info] Databáze není dostupná (${errorCode || 'EAI_AGAIN'}). Seeding přeskočen, aplikace běží v režimu in-memory fallback.`);
      return { action: 'skipped', email: targetEmail, details: 'Database connection failed, falling back to local memory.' };
    }

    console.error(`[Admin Seed Error]:`, err);
    return { action: 'error', email: targetEmail, details: errorMsg };
  }
}


// Profil Sofie (vlna R): plná administrativní práva, nahrazuje funkci Oriona.
// Heslo jen z env SOFIE_ADMIN_PASSWORD, žádný secret v kódu. Bez env se
// profil nezakládá. Existující profil se nepřepisuje, jen se srovná role.
export async function ensureSofieProfile(): Promise<{ action: string; email: string }> {
  const email = (process.env.SOFIE_ADMIN_EMAIL || 'sofie@tatovacesta.cz').trim();
  const password = (process.env.SOFIE_ADMIN_PASSWORD || '').trim();
  if (!prisma || !isPrismaAvailable()) return { action: 'skipped', email };
  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      if (existing.role !== 'SUPER_ADMIN' || existing.status !== 'ACTIVE') {
        await prisma.user.update({ where: { id: existing.id }, data: { role: 'SUPER_ADMIN', status: 'ACTIVE' } });
        return { action: 'updated', email };
      }
      return { action: 'exists', email };
    }
    if (!password) return { action: 'skipped-no-password', email };
    await prisma.user.create({
      data: {
        email,
        name: 'Sofie',
        passwordHash: await hashPassword(password),
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
      },
    });
    return { action: 'created', email };
  } catch (err) {
    console.error('[Sofie Seed Error]:', err);
    return { action: 'error', email };
  }
}
