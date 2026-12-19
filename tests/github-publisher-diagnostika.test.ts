import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  resolveGithubPublisherConfig,
  diagnoseGithubPublisher,
  gitAuthEnv,
  redactGithubSecret,
} from '../src/services/githubPublisherConfig';
import { GithubPublisherService } from '../src/services/githubPublisherService';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('GitHub Publisher — konfigurace a diagnostika', () => {
  it('bez env zná cílové repo a větev, token hlásí jako nenastavený', () => {
    const config = resolveGithubPublisherConfig({} as NodeJS.ProcessEnv);
    assert.equal(config.repository, 'jirisar7-eng/TatovaCesta.cz_2.0');
    assert.equal(config.branch, 'main');
    assert.equal(config.tokenConfigured, false);
    const diagnostic = diagnoseGithubPublisher({
      config, userStatus: null, repositoryStatus: null, workTreeAvailable: false,
    });
    assert.equal(diagnostic.category, 'not_configured');
    assert.match(diagnostic.hint, /fine-grained/);
    assert.doesNotMatch(JSON.stringify({ config, diagnostic }), /ghp_|github_pat_/);
  });

  it('rozlišuje neplatný token, neviditelné repo a chybějící checkout', () => {
    const config = resolveGithubPublisherConfig({ GITHUB_TOKEN: 'x' } as NodeJS.ProcessEnv);
    const diag = (userStatus: number | null, repositoryStatus: number | null, workTreeAvailable = true) =>
      diagnoseGithubPublisher({ config, userStatus, repositoryStatus, workTreeAvailable });
    assert.equal(diag(401, null).category, 'token_invalid');
    assert.equal(diag(403, null).category, 'token_forbidden');
    assert.equal(diag(200, 404).category, 'repository_not_found');
    assert.equal(diag(200, 200, false).category, 'worktree_unavailable');
    assert.equal(diag(200, 200).category, 'ok');
    assert.equal(diag(200, 200).authenticated, true);
  });

  it('neplatné nastavení cíle je invalid_config, ne tichý default', () => {
    const config = resolveGithubPublisherConfig({ GITHUB_REPOSITORY: 'bez-lomitka', GITHUB_TOKEN: 'x' } as NodeJS.ProcessEnv);
    assert.equal(config.valid, false);
    assert.equal(
      diagnoseGithubPublisher({ config, userStatus: null, repositoryStatus: null, workTreeAvailable: true }).category,
      'invalid_config',
    );
  });

  it('token nejde do URL ani argumentů a redakce ho maže', () => {
    const env = gitAuthEnv('tajny-token');
    assert.equal(env.GIT_TERMINAL_PROMPT, '0');
    assert.match(env.GIT_CONFIG_VALUE_0 || '', /^AUTHORIZATION: basic /);
    assert.doesNotMatch(env.GIT_CONFIG_VALUE_0 || '', /tajny-token/);
    const redacted = redactGithubSecret(
      'fetch https://tajny-token@github.com/a/b.git AUTHORIZATION: basic abc123=',
      'tajny-token',
    );
    assert.doesNotMatch(redacted, /tajny-token|abc123/);
    for (const file of ['src/services/githubPublish.ts', 'src/services/githubPublisherService.ts']) {
      assert.doesNotMatch(read(file), /\$\{token\}@github\.com/);
    }
  });

  it('status vrací repo/větev/diagnostiku vždy a nic nezakládá ani nemaže', () => {
    const routes = read('src/routes/adminSystemRoutes.ts');
    assert.match(routes, /repository: config\.repository/);
    assert.match(routes, /branch: config\.branch/);
    assert.match(routes, /diagnostic,/);
    const service = read('src/services/githubPublisherService.ts');
    assert.doesNotMatch(service, /'init'|rm', \['-rf', '\.git'\]|auto-heal/i);
    assert.match(service, /checkWorkTree/);
    assert.doesNotMatch(service, /DRAFT_CREATED|ciStatus: 'SUCCESS'/);
  });

  it('compose a .env.example nesou cíl, token jen jako serverovou proměnnou', () => {
    const compose = read('docker-compose.prod.yml');
    assert.match(compose, /GITHUB_REPOSITORY: \$\{GITHUB_REPOSITORY:-jirisar7-eng\/TatovaCesta\.cz_2\.0\}/);
    assert.match(compose, /GITHUB_TOKEN: \$\{GITHUB_TOKEN:-\}/);
    assert.doesNotMatch(compose, /ghp_|github_pat_/);
    const example = read('.env.example');
    assert.match(example, /^GITHUB_TOKEN=$/m);
    assert.match(example, /fine-grained/);
  });

  it('copilot větev musí mít prefix a platný název', () => {
    assert.doesNotThrow(() => GithubPublisherService.validateCopilotBranch('copilot/test-123'));
    assert.throws(() => GithubPublisherService.validateCopilotBranch('main'));
    assert.throws(() => GithubPublisherService.validateCopilotBranch('copilot/../main'));
    assert.throws(() => GithubPublisherService.validateCopilotBranch('copilot/test;rm'));
  });
});
