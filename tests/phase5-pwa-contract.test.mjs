import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Phase 5 PWA manifest is valid JSON and icons exist on disk', () => {
  const raw = fs.readFileSync(path.resolve('manifest.webmanifest'), 'utf8');
  const manifest = JSON.parse(raw);
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.theme_color, '#065F46');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
  for (const icon of manifest.icons) {
    assert.equal(fs.existsSync(path.resolve(icon.src)), true, `Missing icon: ${icon.src}`);
  }
});

test('Phase 5 offline Service Worker caches core Phase 1-4 modules', () => {
  const sw = fs.readFileSync(path.resolve('sw.js'), 'utf8');
  for (const asset of [
    'vault-crypto.js',
    'auth-sync.js',
    'pdf-extract.js',
    'csv-extract.js',
    'profile-ingestor.js',
    'pilot-v1.js',
    'ai-grounding.js',
    'EmploStart-User-Manual.pdf'
  ]) {
    assert.ok(sw.includes(asset), `sw.js must precache ${asset}`);
  }
});

test('Phase 5 OpenAPI 3.1 contract and platform roadmap exist', () => {
  const openapi = fs.readFileSync(path.resolve('docs', 'openapi-sync-v1.yaml'), 'utf8');
  const roadmap = fs.readFileSync(path.resolve('docs', 'PLATFORM_SYNC_ROADMAP.md'), 'utf8');
  assert.ok(openapi.includes('openapi: 3.1.0'));
  assert.ok(openapi.includes('/api/vault/{clientId}'));
  assert.ok(roadmap.includes('Tauri v2'));
  assert.ok(roadmap.includes('Android App'));
});
