import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Phase 4 (BB-05): sw.js PRECACHE_URLS covers all index.html scripts and data/*.json and points to existing files', () => {
  const swSrc = fs.readFileSync(path.resolve('sw.js'), 'utf8');
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');

  const swUrls = [...swSrc.matchAll(/'(\.[^']+)'/g)].map((m) => m[1]);
  assert.ok(swUrls.length >= 40, 'Expected complete precache list in sw.js');

  for (const rel of swUrls) {
    if (rel === './') continue;
    const diskPath = path.resolve(rel.replace(/^\.\//, ''));
    assert.equal(fs.existsSync(diskPath), true, `Precache entry missing on disk: ${rel}`);
  }

  const scriptSrcs = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map((m) => './' + m[1]);
  for (const s of scriptSrcs) {
    assert.equal(swUrls.includes(s), true, `index.html script missing from sw.js PRECACHE_URLS: ${s}`);
  }

  for (const jsonFile of fs.readdirSync(path.resolve('data')).filter((f) => f.endsWith('.json'))) {
    const rel = './data/' + jsonFile;
    assert.equal(swUrls.includes(rel), true, `data file missing from sw.js PRECACHE_URLS: ${rel}`);
  }
});

test('Phase 4 (IA-05): docs/openapi-sync-v1.yaml documents all active serverless routes in api/', () => {
  const spec = fs.readFileSync(path.resolve('docs', 'openapi-sync-v1.yaml'), 'utf8');
  const apiFiles = fs
    .readdirSync(path.resolve('api'))
    .filter((f) => f.endsWith('.js') && !f.startsWith('_') && f !== 'cloudflare-worker.js');
  for (const file of apiFiles) {
    const route = '/api/' + file.replace(/\.js$/, '');
    assert.equal(spec.includes(route), true, `OpenAPI spec missing route: ${route}`);
  }
});

test('Phase 4 (IA-06): GitHub Actions workflows pin all third-party uses: references to 40-char commit SHAs', () => {
  const wfDir = path.resolve('.github', 'workflows');
  const files = fs.readdirSync(wfDir).filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'));
  for (const file of files) {
    const content = fs.readFileSync(path.join(wfDir, file), 'utf8');
    const usesMatches = [...content.matchAll(/uses:\s*([^\s#]+)/g)].map((m) => m[1]);
    assert.ok(usesMatches.length > 0, `${file} should contain at least one uses: reference`);
    for (const ref of usesMatches) {
      assert.match(ref, /@[0-9a-f]{40}$/, `${file} must pin action to 40-char SHA, got: ${ref}`);
    }
  }
});
