import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { COCKPIT_BASE_URL, COCKPIT_LINKS } from '../src/config/cockpitLinks';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('Správa serveru přes Cockpit', () => {
  it('odkazy míří na Cockpit, terminál, Podman, logy a služby', () => {
    assert.equal(COCKPIT_BASE_URL, 'https://cockpit.tatovacesta.cz');
    assert.deepEqual(
      COCKPIT_LINKS.map((link) => [link.id, link.href]),
      [
        ['overview', 'https://cockpit.tatovacesta.cz/system'],
        ['terminal', 'https://cockpit.tatovacesta.cz/system/terminal'],
        ['containers', 'https://cockpit.tatovacesta.cz/podman'],
        ['logs', 'https://cockpit.tatovacesta.cz/system/logs'],
        ['services', 'https://cockpit.tatovacesta.cz/system/services'],
      ],
    );
    const podman = COCKPIT_LINKS.find((link) => link.id === 'containers');
    assert.match(podman?.description ?? '', /Docker kontejnery se v něm nemusí zobrazit/);
  });

  it('UI je rozcestník bez runtime API a bez předstíraného stavu', () => {
    const ui = read('src/components/admin/CockpitManagement.tsx');
    assert.match(ui, /Server přes Cockpit/);
    assert.match(ui, /samostatné přihlášení serverovým účtem/);
    assert.match(ui, /nemá připojený Docker socket ani proxy/);
    assert.match(ui, /Stav Cockpitu ani kontejnerů se z této stránky neověřuje/);
    assert.match(ui, /target="_blank"/);
    assert.match(ui, /rel="noopener noreferrer"/);
    assert.doesNotMatch(ui, /apiFetch|\/api\/admin\/vps|Restartovat kontejner|API runtime/);
    assert.equal(existsSync(new URL('../src/components/admin/VpsManagement.tsx', import.meta.url)), false);
    assert.equal(existsSync(new URL('../src/routes/adminVpsRoutes.ts', import.meta.url)), false);
  });

  it('server ani compose nemají docker-proxy, socket ani runtime proměnné', () => {
    for (const path of ['server.ts', 'docker-compose.prod.yml', '.env.example']) {
      const src = read(path);
      assert.doesNotMatch(src, /docker-proxy|docker-socket-proxy|DOCKER_HOST|PODMAN_API|adminVpsRoutes|\/api\/admin\/vps/, path);
    }
    assert.doesNotMatch(read('docker-compose.prod.yml'), /docker\.sock/);
  });

  it('audit kontejnerů a logů pravdivě hlásí UNKNOWN místo falešného PASS', () => {
    const core = read('src/services/audit/infrastructure/infrastructureCore.ts');
    assert.doesNotMatch(core, /callDockerApiReadOnly|cleanDockerLogsStream|DOCKER_HOST|PODMAN_API/);
    const part1 = read('src/services/audit/infrastructure/infrastructurePart1.ts');
    assert.match(part1, /status: 'UNKNOWN'/);
    assert.match(part1, /Stav kontejnerů se z portálu neověřuje/);
    const part3 = read('src/services/audit/infrastructure/infrastructurePart3.ts');
    assert.match(part3, /status: 'UNKNOWN'/);
    assert.match(part3, /Logy se z portálu neanalyzují/);
    assert.doesNotMatch(part3, /App running smoothly|Zanalyzováno 50 řádků/);
  });
});
