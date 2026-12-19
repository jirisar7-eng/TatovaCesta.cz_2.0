import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { roleAtLeast, roleLevel, ROLE_LEVELS, RBAC_ROLES } from '../src/config/rbac';
import { AuthService } from '../src/services/authService';
import { EsbirkaScheduler } from '../src/services/esbirka/EsbirkaScheduler';
import { EsbirkaQuotaGuard } from '../src/services/esbirka/EsbirkaQuotaGuard';
import { EsbirkaLockGuard } from '../src/services/esbirka/EsbirkaLockGuard';
import { EsbirkaLegalRepository } from '../src/services/esbirka/EsbirkaLegalRepository';

// Hierarchie rolí v backendu (19. 12. 2026): majitel SUPER_ADMIN_OWNER
// dostal při manuální synchronizaci e-Sbírky „Unauthorized manual sync
// attempt: user role 'SUPER_ADMIN_OWNER' is insufficient. Required:
// ADMIN.“ — přesný seznam rolí bez majitele. Nově centrální
// roleAtLeast v config/rbac a všechna backendová porovnání přes ni;
// nižší a neznámé role zůstávají fail-closed.

const read = (p: string) => fs.readFileSync(p, 'utf8');

test('roleAtLeast: majitel nad SUPER_ADMIN, nižší fail-closed', () => {
  assert.equal(roleAtLeast('SUPER_ADMIN_OWNER', 'ADMIN'), true);
  assert.equal(roleAtLeast('SUPER_ADMIN_OWNER', 'SUPER_ADMIN'), true);
  assert.equal(roleAtLeast('SUPER_ADMIN_OWNER', 'SUPER_ADMIN_OWNER'), true);
  assert.equal(roleAtLeast('SUPER_ADMIN', 'SUPER_ADMIN_OWNER'), false);
  assert.equal(roleAtLeast('ADMIN', 'SUPER_ADMIN'), false);
  assert.equal(roleAtLeast('SYSTEM_ADMIN', 'ADMIN'), true);
  assert.equal(roleAtLeast('MODERATOR', 'ADMIN'), false);
  assert.equal(roleAtLeast('USER', 'MODERATOR'), false);
  assert.equal(roleAtLeast('NEZNAME', 'USER'), false);
  assert.equal(roleAtLeast('SUPER_ADMIN_OWNER', 'NEZNAME'), false);
  assert.equal(roleAtLeast(undefined, 'ADMIN'), false);
  assert.equal(roleAtLeast(null, 'ADMIN'), false);
  assert.equal(roleLevel('SUPER_ADMIN_OWNER'), 7);
  assert.equal(roleLevel('cokoliv'), 0);
  for (const role of RBAC_ROLES) assert.ok(ROLE_LEVELS[role] > 0, role);
  // AuthService.hasPermission používá stejnou hierarchii
  assert.equal(AuthService.hasPermission('SUPER_ADMIN_OWNER' as any, 'ADMIN' as any), true);
  assert.equal(AuthService.hasPermission('ADMIN' as any, 'SUPER_ADMIN' as any), false);
});

test('e-Sbírka manuální sync: majitel projde, nižší a chybějící role 403', async () => {
  EsbirkaScheduler.resetForTesting();
  EsbirkaLockGuard.resetForTesting();
  EsbirkaQuotaGuard.resetForTesting();
  EsbirkaLegalRepository.resetForTesting();
  EsbirkaQuotaGuard.setMinIntervalForTesting(0);
  const mockClient = {
    fetchAct: async () => ({
      predpis: {
        cislo: 89, rok: 2012, sbirka: 'Sb.', nazev: 'Občanský zákoník',
        zkratka: 'OZ', typ: 'ZAKON', category: 'FAMILY_LAW', stav: 'ACTIVE',
        datumVyhlaseni: '2012-03-22', datumUcinnostiOd: '2014-01-01',
        paragrafy: [{ cislo: '858', nazev: 'Rodičovská odpovědnost', text: 'Text.' }],
      },
    }),
  };
  const result: any = await EsbirkaScheduler.triggerManualSync({
    actCode: '89/2012', userId: 'majitel-1', userRole: 'SUPER_ADMIN_OWNER',
    apiClientOverride: mockClient,
  });
  assert.notEqual(result?.status, 'FAILED', 'majitelův sync nesmí skončit autorizací');
  for (const userRole of ['USER', 'MODERATOR', 'VOLUNTEER', undefined, 'NEZNAME']) {
    await assert.rejects(
      () => EsbirkaScheduler.triggerManualSync({
        actCode: '89/2012', userId: 'x-1', userRole, apiClientOverride: mockClient,
      }),
      (err: any) => err?.code === 'AUTHORIZATION_ERROR' && err?.httpStatus === 403,
      `role ${String(userRole)} musí být odmítnuta`,
    );
  }
});

test('backend: žádná přesná porovnání ADMIN/SUPER_ADMIN bez majitele', () => {
  const files = [
    'src/services/esbirka/EsbirkaScheduler.ts',
    'src/routes/adminRoutes.ts', 'src/routes/supportTicketRoutes.ts',
    'src/routes/synthesisRoutes.ts', 'src/routes/pracovniciRoutes.ts',
    'src/routes/portalRoutes.ts', 'src/routes/adminSystemRoutes.ts',
    'src/routes/adminUsersRoutes.ts', 'src/routes/complianceRoutes.ts',
    'src/routes/legalGdprRoutes.ts', 'src/routes/subjektRoutes.ts',
    'src/services/agentHandlers/documentProcessorHandler.ts',
    'src/services/audit/auditRegistryEngine.ts',
    'src/services/controlPlaneService.ts', 'src/services/submissionDraftService.ts',
    'src/services/controlPlaneAuthorization.ts', 'src/services/orion/orionControlPlane.ts',
    'src/services/githubPublish.ts', 'src/services/verifiedInfo/verifiedInfoPart2.ts',
    'src/services/verifiedInfo/verifiedInfoPart3.ts', 'src/core/moduleEngine.ts',
  ];
  for (const file of files) {
    const src = read(file);
    assert.match(src, /roleAtLeast/, file);
    assert.doesNotMatch(src, /role\s*(===|!==)\s*'(ADMIN|SUPER_ADMIN)'/, file);
    assert.doesNotMatch(src, /\['ADMIN', 'SUPER_ADMIN'\]\.includes/, file);
  }
  // Ochranné guardy cíle: majitel jako cíl je chráněný všude
  assert.match(read('src/routes/agentApiRoutes.ts'), /roleAtLeast\(target\.role, 'SUPER_ADMIN'\)/);
  assert.match(read('src/services/userDataService.ts'), /Účet majitele nelze zablokovat/);
  assert.match(read('src/services/authService.ts'), /Účet majitele nelze smazat/);
  // stateRoutes už nedosazuje výchozí ADMIN, když role chybí
  assert.doesNotMatch(read('src/routes/stateRoutes.ts'), /req\.user\?\.role \|\| 'ADMIN'/);
});
