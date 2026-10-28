import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';

const apps: ReturnType<typeof buildApp>[] = [];
afterEach(async () => { await Promise.all(apps.splice(0).map((app) => app.close())); });

async function createHostedApp(env: Record<string, string> = {}) {
  const root = await mkdtemp(join(tmpdir(), 'somapath-static-'));
  await mkdir(join(root, 'assets'));
  await writeFile(join(root, 'index.html'), '<!doctype html><title>SomaPath</title>');
  await writeFile(join(root, 'assets', 'app-abc123.js'), 'console.log(1)');
  const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
  const app = buildApp({ curriculum, modelClient: createMockModelClient(), pdf: createPdfRenderer(), zambiaEcePdf: createZambiaEcePdfRenderer(),
    config: loadConfig({ NODE_ENV: 'test', ...env }), staticRoot: root });
  apps.push(app); return app;
}

describe('hosting: one server for the app and the API', () => {
  it('serves the built frontend, caches hashed assets and revalidates index.html', async () => {
    const app = await createHostedApp();
    const home = await app.inject({ url: '/' });
    expect(home.statusCode).toBe(200);
    expect(home.headers['content-type']).toContain('text/html');
    expect(home.headers['cache-control']).toBe('no-cache');
    const asset = await app.inject({ url: '/assets/app-abc123.js' });
    expect(asset.statusCode).toBe(200);
    expect(asset.headers['cache-control']).toContain('immutable');
  });

  it('loads the app for any page address and keeps API not-found answers as JSON', async () => {
    const app = await createHostedApp();
    const page = await app.inject({ url: '/review/UG-LS-MATH', headers: { accept: 'text/html,*/*' } });
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('<title>SomaPath</title>');
    const api = await app.inject({ url: '/api/nothing-here', headers: { accept: 'text/html' } });
    expect(api.statusCode).toBe(404);
    expect(api.json()).toEqual({ error: { code: 'NOT_FOUND', message: 'Not found.' } });
    const data = await app.inject({ url: '/missing.json', headers: { accept: 'application/json' } });
    expect(data.statusCode).toBe(404);
  });

  it('allows the blob: PDF preview and the pdf.js worker, and upgrades requests only on HTTPS', async () => {
    const plain = await createHostedApp({ FRONTEND_ORIGIN: 'http://192.168.1.10:3001' });
    const plainCsp = String((await plain.inject({ url: '/api/health' })).headers['content-security-policy']);
    expect(plainCsp).toContain("frame-src 'self' blob:");
    expect(plainCsp).toContain("worker-src 'self' blob:");
    expect(plainCsp).not.toContain('upgrade-insecure-requests');
    const secure = await createHostedApp({ FRONTEND_ORIGIN: 'https://somapath.example.org' });
    const secureCsp = String((await secure.inject({ url: '/api/health' })).headers['content-security-policy']);
    expect(secureCsp).toContain('upgrade-insecure-requests');
  });

  it('still answers, with a request id, when running behind a trusted proxy', async () => {
    const app = await createHostedApp({ TRUST_PROXY: 'true' });
    const response = await app.inject({ url: '/api/health', remoteAddress: '10.0.0.2', headers: { 'x-forwarded-for': '41.210.1.1' } });
    expect(response.statusCode).toBe(200);
    expect(response.headers['x-request-id']).toBeTruthy();
  });
});
