import { describe, it, expect } from 'vitest';
import fs from 'fs';
import { categorizeContainerApiError, containerApiDiagnostics } from '../src/routes/adminVpsRoutes';

describe('VPS runtime proxy a diagnostika', () => {
  it('kategorizuje chyby bez interních detailů', () => {
    expect(categorizeContainerApiError({ code: 'ENOENT' })).toBe('socket_missing');
    expect(categorizeContainerApiError({ code: 'ECONNREFUSED' })).toBe('connect');
    expect(categorizeContainerApiError({ code: 'ENOTFOUND' })).toBe('dns');
    expect(categorizeContainerApiError(new Error('CONTAINER_API_TIMEOUT'))).toBe('timeout');
    expect(categorizeContainerApiError(null, 403)).toBe('http');
  });
  it('diagnostika neobsahuje adresu ani cestu socketu', () => {
    const d = containerApiDiagnostics('socket_missing');
    expect(JSON.stringify(d)).not.toMatch(/docker\.sock|2375|http/);
    expect(d.hint).toContain('socket-proxy');
  });
  it('compose má omezenou proxy bez veřejného portu a socket jen v proxy read-only', () => {
    const c = fs.readFileSync('docker-compose.prod.yml', 'utf8');
    expect(c).toContain('tecnativa/docker-socket-proxy');
    expect(c).toContain('CONTAINERS: 1');
    expect(c).toContain('ALLOW_RESTARTS: 1');
    expect(c).toContain('POST: 0');
    expect(c).toContain('/var/run/docker.sock:/var/run/docker.sock:ro');
    expect(c).toContain('DOCKER_HOST: http://docker-proxy:2375');
    const proxyBlock = c.split('docker-proxy:')[1].split('postgres:')[0];
    expect(proxyBlock).not.toContain('ports:');
    // socket mount exactly once (only proxy, not app)
    expect(c.split('docker.sock').length - 1).toBe(2);
  });
});
