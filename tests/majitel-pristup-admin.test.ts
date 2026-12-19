import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AuthService } from '../src/services/authService';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// Regrese 19. 12. 2026: majitel (SUPER_ADMIN_OWNER) dostal v GitHub
// Publisheru „403 Access Restricted", protože frontend testoval přesně
// role === 'SUPER_ADMIN'. Backend přitom majitele pouští (hierarchie
// OWNER 7 >= SUPER_ADMIN 6, requirePermission má bypass pro obě role).
describe('Přístup majitele (SUPER_ADMIN_OWNER) do administrace', () => {
  it('backend hierarchie: majitel splňuje SUPER_ADMIN i ADMIN', () => {
    assert.equal(AuthService.hasPermission('SUPER_ADMIN_OWNER' as any, 'SUPER_ADMIN' as any), true);
    assert.equal(AuthService.hasPermission('SUPER_ADMIN_OWNER' as any, 'ADMIN' as any), true);
    assert.equal(AuthService.hasPermission('ADMIN' as any, 'SUPER_ADMIN' as any), false);
    assert.equal(AuthService.hasPermission('USER' as any, 'SUPER_ADMIN' as any), false);
  });

  it('GitHub Publisher používá hierarchii hasRole, ne přesnou shodu role', () => {
    const src = read('src/components/admin/GitHubPublisher.tsx');
    assert.match(src, /hasRole\('SUPER_ADMIN'\)/);
    assert.doesNotMatch(src, /currentUser\?\.role === 'SUPER_ADMIN'/);
    assert.match(src, /výhradně pro majitele a účet s rolí SUPER_ADMIN/);
  });

  it('ostatní frontendové kontroly majitele nevynechávají', () => {
    const files = [
      'src/components/admin/AdminDashboard.tsx',
      'src/components/admin/subjekty/useSubjektManager.ts',
      'src/components/experimental/ExperimentalLabPage.tsx',
      'src/components/private/UserSupportTicketingView.tsx',
      'src/components/public/GdprComplianceCenterPage.tsx',
    ];
    for (const file of files) {
      const src = read(file);
      assert.match(src, /SUPER_ADMIN_OWNER/, file);
      // Žádný seznam rolí bez majitele, který by ho zamkl venku.
      assert.doesNotMatch(src, /\['ADMIN', 'SUPER_ADMIN'\]\.includes/, file);
    }
  });

  it('backend GitHub endpointů zůstává fail-closed pro nižší role', () => {
    const routes = read('src/routes/adminSystemRoutes.ts');
    assert.match(routes, /requireRole\('SUPER_ADMIN'\)/);
    assert.match(routes, /requirePermission\('system\.github\.publish'\)/);
  });
});
