import fs from 'fs';
import { defineConfig } from '@playwright/test';

// E2E testy portálu (19. 12. 2026). Reporty:
// - HTML do playwright-report/ (administrace /test-report)
// - JSON do playwright-report/results.json — čte ho QA audit
//   (src/services/qa/e2eReport.ts) a pravdivě vyhodnocuje PASS/FAIL.
// V produkčním Docker image je systémový Chromium; cestu předává
// PLAYWRIGHT_CHROMIUM_PATH. Lokálně se použije Playwright prohlížeč.
const chromiumPath = [process.env.PLAYWRIGHT_CHROMIUM_PATH, '/usr/bin/chromium-browser', '/usr/bin/chromium']
  .find((p) => p && fs.existsSync(p));

export default defineConfig({
  testDir: './e2e',
  testIgnore: ['**/src/tests/**', '**/tests/**'],
  timeout: 60_000,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-report/results.json' }]
  ],
  outputDir: 'test-results',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://127.0.0.1:3000',
    trace: 'retain-on-failure',
    launchOptions: chromiumPath
      ? { executablePath: chromiumPath, args: ['--no-sandbox', '--disable-dev-shm-usage'] }
      : { args: ['--no-sandbox', '--disable-dev-shm-usage'] }
  }
});
