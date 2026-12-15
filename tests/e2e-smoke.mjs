import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('C:\\Users\\MRNJ2\\decipher\\node_modules\\playwright'));
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2',
  '.pdf': 'application/pdf', '.csv': 'text/csv', '.txt': 'text/plain; charset=utf-8'
};

function startStaticServer(dir) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
      if (cleanUrl === '/') cleanUrl = '/index.html';
      const target = path.join(dir, cleanUrl.replace(/^\/+/, ''));
      if (!target.startsWith(dir) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(target).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: 'http://127.0.0.1:' + srv.address().port }));
  });
}

const launchOpts = { headless: true };
const localChrome = 'C:\\Users\\MRNJ2\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
if (process.platform === 'win32' && fs.existsSync(localChrome)) {
  launchOpts.executablePath = localChrome;
}

const { srv, url } = await startStaticServer(rootDir);
const browser = await chromium.launch(launchOpts);

try {
  for (const vp of [
    { name: 'android_360x800', width: 360, height: 800, isMobile: true, hasTouch: true },
    { name: 'webview_412x915', width: 412, height: 915, isMobile: true, hasTouch: true },
    { name: 'desktop_1366x768', width: 1366, height: 768, isMobile: false, hasTouch: false }
  ]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });

    await p.goto(url + '/', { waitUntil: 'networkidle' });
    await p.waitForTimeout(1200);

    // 1. Bottom tabs must be directly clickable on first arrival (zero blocking tour overlay)
    for (const step of ['chat', 'videos', 'resources', 'settings', 'profile']) {
      await p.click(`.bottom-nav .bottom-tab[data-step="${step}"]`);
      const shown = await p.isVisible(`#view-${step}:not([hidden])`);
      assert.equal(shown, true, `${vp.name}: #view-${step} failed to open via bottom tab`);
    }

    // 2. Horizontal overflow check
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `${vp.name}: horizontal overflow detected`);

    // 3. Tools topbar button -> Pilot Snapshot -> Context Manager -> Helping Hand Alpha
    await p.click('.app-topbar [data-nav="tools"]');
    assert.equal(await p.isVisible('#view-tools:not([hidden])'), true, `${vp.name}: Tools did not open`);
    await p.click('#pilot-run-bundle');
    assert.ok((await p.locator('#pilot-output-box').innerText()).trim().length > 20, `${vp.name}: Pilot snapshot empty`);

    await p.fill('#ctx-detail-label', 'Smoke Proof');
    await p.fill('#ctx-detail-text', 'Automated test note');
    await p.click('#ctx-details-form button[type="submit"]');
    assert.ok((await p.locator('#ctx-active-list').innerText()).includes('Smoke Proof'), `${vp.name}: Context add failed`);
    await p.click('#ctx-wipe-all');

    await p.click('.bottom-nav .bottom-tab[data-step="chat"]');
    await p.fill('#chat-tbd-input', 'How do I fix my outreach?');
    await p.click('#chat-tbd-form button[type="submit"]');
    await p.waitForFunction(() => document.querySelectorAll('#chat-tbd-feed > *').length >= 3, { timeout: 5000 });
    assert.ok((await p.locator('#chat-tbd-feed > *').count()) >= 3, `${vp.name}: Emplobot Alpha failed to reply`);

    // 4. Settings AMOLED switch
    await p.click('.bottom-nav .bottom-tab[data-step="settings"]');
    await p.selectOption('#settings-theme-select', 'amoled');
    assert.equal(await p.getAttribute('html', 'data-amoled'), '1', `${vp.name}: AMOLED mode did not activate`);

    assert.deepEqual(errs, [], `${vp.name}: console/page errors: ${errs.join('; ')}`);
    await ctx.close();
  }
  console.log('ALL 3-VIEWPORT EMPLOSTART E2E SMOKE CHECKS PASSED.');
} finally {
  await browser.close();
  srv.close();
}
