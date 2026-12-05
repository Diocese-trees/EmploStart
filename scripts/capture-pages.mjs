import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';

// Both public landing pages. Override the base URLs when capturing a local
// build, e.g. EMPLOWISE_URL=http://127.0.0.1:8141 npm run shots.
const sites = [
  {
    repo: 'emplowise',
    baseUrl: process.env.EMPLOWISE_URL || 'https://diocese-trees.github.io/Emplowise-Website-Phase-I',
    routes: ['/'],
  },
  {
    repo: 'emplostart',
    baseUrl: process.env.EMPLOSTART_URL || 'https://diocese-trees.github.io/EmploStart',
    routes: ['/'],
  },
];

const slugFor = (route) => {
  const slug = route.replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9-]+/gi, '-');
  return slug || 'home';
};

const settle = async (page) => {
  await page.evaluate(async () => {
    const step = Math.max(320, window.innerHeight * 0.8);
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(250);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
});

try {
  for (const site of sites) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });

    for (const route of site.routes) {
      const url = new URL(route, site.baseUrl).href;
      await page.goto(url, { waitUntil: 'networkidle' });
      await settle(page);
      await page.waitForLoadState('networkidle');

      const slug = slugFor(route);
      const file = join('screenshots', site.repo, `${slug}.png`);
      await mkdir(dirname(file), { recursive: true });
      await page.screenshot({ path: file, fullPage: true, animations: 'disabled' });
      console.log(`${site.repo} ${route} -> ${file}`);
    }

    await page.close();
  }
} finally {
  await browser.close();
}
