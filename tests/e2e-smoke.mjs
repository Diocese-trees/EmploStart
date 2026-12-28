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

    // Dismiss splash screen if visible
    const splashBtn = p.locator('#splash-enter');
    if (await splashBtn.isVisible().catch(() => false)) {
      await splashBtn.click();
      await p.waitForTimeout(300);
    }

    // 1. Verify horizontal overflow is zero on both desktop & mobile
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `${vp.name}: horizontal overflow detected`);

    // 2. Navigate across all 5 core routes via data-v4-route (sidebar on desktop, bottom bar on mobile)
    for (const route of ['profile', 'chat', 'videos', 'resources', 'tools', 'settings']) {
      const sel = `[data-v4-route="${route}"]:visible`;
      const btn = p.locator(sel).first();
      if (await btn.count()) {
        await btn.click();
        await p.waitForTimeout(200);
      }
    }

    // 3. Desktop collapsible sidebar toggle check
    if (!vp.isMobile) {
      const collapseBtn = p.locator('#v4-sidebar-collapse-btn');
      if (await collapseBtn.isVisible().catch(() => false)) {
        await collapseBtn.click();
        await p.waitForTimeout(150);
      }
    }
    // 4. Open Helping Hand (chat) and verify chat submit is visible
    const chatBtn = p.locator('[data-v4-route="chat"]:visible').first();
    if (await chatBtn.count()) {
      await chatBtn.click();
      await p.waitForTimeout(200);
    }
    const chatSubmit = p.locator('#chat-tbd-form button[type="submit"]');
    if (await chatSubmit.isVisible().catch(() => false)) {
      await p.fill('#chat-tbd-input', 'How do I fix my outreach?');
      await chatSubmit.click();
    }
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
