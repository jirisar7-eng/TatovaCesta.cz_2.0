#!/usr/bin/env node
// Odešle všechny URL ze sitemap.xml do IndexNow (Seznam, Bing, Yandex…).
// Použití: node scripts/indexnow-submit.mjs [https://tatovacesta.cz]
const base = (process.argv[2] || 'https://tatovacesta.cz').replace(/\/$/, '');
const host = new URL(base).host;
const KEY = '7129ae41704b4c85885cb101cdcc4425';

const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
if (!urlList.length) { console.error('Sitemap bez URL'); process.exit(1); }
console.log(`URL k odeslání: ${urlList.length}`);

for (const endpoint of ['https://api.indexnow.org/indexnow', 'https://search.seznam.cz/indexnow']) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${base}/${KEY}.txt`, urlList }),
  });
  console.log(endpoint, res.status, (await res.text()).slice(0, 200));
}
