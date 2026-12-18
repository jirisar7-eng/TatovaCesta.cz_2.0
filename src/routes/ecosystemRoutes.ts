import { Router } from 'express';
import { ECOSYSTEM_PROJECTS } from '../config/ecosystemProjects';
import { fetchProjectCatalog } from '../services/synthesisControlClient';

// Rozcestník ekosystému (vlna N): statický katalog je základ pravdy,
// Control může doplnit viditelnost a ověřenou adresu projektu.
// Bez napojeného Controlu se vrací statický katalog.
const router = Router();

export function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

router.get('/projects', async (_req, res) => {
  const catalog = await fetchProjectCatalog();
  if (!catalog) {
    return res.json({ source: 'static', projects: ECOSYSTEM_PROJECTS });
  }
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const projects = ECOSYSTEM_PROJECTS.map((p) => {
    const remote = bySlug.get(p.slug);
    if (!remote) return p;
    return {
      ...p,
      name: remote.name || p.name,
      description: remote.description || p.description,
      // Adresu a stav „běží“ smí přidat jen Control, nikdy odhad.
      // A jen https — javascript:/data: URL z odpovědi by se jinak
      // dostala do href na veřejné stránce.
      url: remote.visible && isHttpsUrl(remote.url) ? remote.url : p.url,
      status: remote.visible && isHttpsUrl(remote.url) ? ('bezi' as const) : p.status,
    };
  });
  return res.json({ source: 'control', projects });
});

export default router;
