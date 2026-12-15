import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import '../js/csv-extract.js';
import '../js/profile-ingestor.js';
import '../js/context-manager.js';

const csvMod = globalThis.EmploStartCsv;
const ingestMod = globalThis.EmploStartIngestor;
const ctxMod = globalThis.EmploStartContext;

test('Security: vercel.json enforces strict CSP without unsafe-inline and sets Permissions-Policy', () => {
  const cfg = JSON.parse(fs.readFileSync(path.resolve('vercel.json'), 'utf8'));
  const allHeaders = cfg.headers.find((h) => h.source === '/(.*)').headers;
  const csp = allHeaders.find((h) => h.key === 'Content-Security-Policy');
  const perm = allHeaders.find((h) => h.key === 'Permissions-Policy');
  assert.ok(csp, 'Missing Content-Security-Policy header');
  assert.ok(perm, 'Missing Permissions-Policy header');
  assert.match(csp.value, /script-src 'self'/);
  assert.match(csp.value, /style-src 'self'/);
  assert.match(csp.value, /object-src 'none'/);
  assert.match(csp.value, /frame-ancestors 'none'/);
  assert.equal(/unsafe-inline/.test(csp.value), false, 'CSP must not allow unsafe-inline');
});

test('Security: HTML pages have zero inline scripts, zero inline styles, and zero orphaned JS IDs', () => {
  for (const htmlFile of ['index.html', 'what-is-emplostart.html', 'privacy.html', 'terms.html', 'more.html']) {
    const pageHtml = fs.readFileSync(path.resolve(htmlFile), 'utf8');
    assert.equal([...pageHtml.matchAll(/<script(?![^>]*src=)[^>]*>/g)].length, 0, `Inline script found in ${htmlFile}`);
    assert.equal(/\sstyle="/i.test(pageHtml), false, `Inline style attribute found in ${htmlFile}`);
  }
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');

  const htmlIds = new Set([...html.matchAll(/id=["']([a-zA-Z0-9_-]+)["']/g)].map((m) => m[1]));
  const jsFiles = fs.readdirSync(path.resolve('js')).filter((f) => f.endsWith('.js'));
  const orphaned = [];
  for (const f of jsFiles) {
    const src = fs.readFileSync(path.resolve('js', f), 'utf8');
    assert.equal(/\binnerHTML\b/.test(src), false, `${f} must not use innerHTML`);
    for (const m of src.matchAll(/getElementById\(["']([a-zA-Z0-9_-]+)["']\)/g)) {
      const id = m[1];
      const dynamicallyCreated = src.includes(`.id = '${id}'`) || src.includes(`.id = "${id}"`);
      if (!htmlIds.has(id) && !dynamicallyCreated) orphaned.push(`${f}->#${id}`);
    }
  }
  assert.deepEqual(orphaned, [], `Orphaned DOM IDs found: ${orphaned.join(', ')}`);
});

test('Security: CSV parser neutralizes spreadsheet formula injection', () => {
  const csv = 'Title,Impact\n=CMD(),"+SUM(1,2)"\n-2+2,@HYPERLINK';
  const parsed = csvMod.parseCsvText(csv);
  assert.equal(parsed.rows[0].title, "'=CMD()");
  assert.equal(parsed.rows[0].impact, "'+SUM(1,2)");
  assert.equal(parsed.rows[1].title, "'-2+2");
  assert.equal(parsed.rows[1].impact, "'@HYPERLINK");
});

test('Security: Ingestor rejects oversized (>5MB) uploads before reading buffer', async () => {
  await assert.rejects(
    () => ingestMod.ingestFile({ name: 'huge.pdf', size: 6 * 1024 * 1024 }),
    /5 MB/
  );
});

test('Security: Context manager stays in session/memory until storage permission is granted', () => {
  const lStore = new Map();
  const sStore = new Map();
  globalThis.localStorage = {
    getItem: (k) => (lStore.has(k) ? lStore.get(k) : null),
    setItem: (k, v) => { lStore.set(k, String(v)); },
    removeItem: (k) => { lStore.delete(k); }
  };
  globalThis.sessionStorage = {
    getItem: (k) => (sStore.has(k) ? sStore.get(k) : null),
    setItem: (k, v) => { sStore.set(k, String(v)); },
    removeItem: (k) => { sStore.delete(k); }
  };

  ctxMod.wipeAllContext();
  ctxMod.addContextItem({ kind: 'details', label: 'Session Only', content: 'Must not touch localStorage yet' });
  assert.equal(lStore.has('emplostart:model_context:v1'), false);
  assert.equal(sStore.has('emplostart:model_context:v1'), true);

  lStore.set('emplostart:storage_perm:v1', '1');
  ctxMod.addContextItem({ kind: 'details', label: 'Permitted', content: 'Now permitted for localStorage' });
  assert.equal(lStore.has('emplostart:model_context:v1'), true);
});
