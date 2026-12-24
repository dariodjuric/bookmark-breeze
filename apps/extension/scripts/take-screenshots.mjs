// Take the Chrome Web Store screenshots from demo mode and save them in the
// "screenshots" folder. Run it with "pnpm screenshots". Each one has a caption
// above the app. The captions are in store-screenshot.mjs.
//
// Options:
//   --raw         Save all the screenshots of the page without captions. The
//                 website uses them. Needs --out.
//   --scale=2     With --raw, take the screenshots at 2x pixel density
//                 (2560x1600), for sharp images on high-density screens.
//   --out=folder  Save the screenshots in this folder instead.

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import {
  APP_SCALE,
  STORE_SCREENSHOTS,
  storeScreenshotHtml,
} from './store-screenshot.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const option = (name) =>
  process.argv.find((arg) => arg.startsWith(`--${name}=`))?.split('=')[1];
const raw = process.argv.includes('--raw');
if (raw && !option('out')) {
  console.error('--raw needs --out, to not mix with the store screenshots.');
  process.exit(1);
}
const outDir = path.resolve(option('out') ?? path.join(root, 'screenshots'));
// The store screenshots show the app a bit smaller. The browser draws it at that
// size, because the small text is sharper than in an image made smaller later.
const deviceScaleFactor = raw ? Number(option('scale') ?? 1) : APP_SCALE;
const port = 5199;

// The Chrome Web Store asks for screenshots of 1280x800 or 640x400.
const viewport = { width: 1280, height: 800 };

// This server uses a different port, cache folder and build folder than
// "pnpm dev". Thus it does not change a dev server that runs at the same time.
const server = await createServer({
  root,
  configFile: path.join(root, 'vite.config.ts'),
  logLevel: 'warn',
  cacheDir: path.join(root, 'node_modules/.vite-screenshots'),
  server: { port, strictPort: true, hmr: { port } },
  build: { outDir: path.join(root, 'node_modules/.screenshots-dist') },
});

const errors = [];
const captures = new Map();
let browser;

try {
  await server.listen();
  browser = await chromium.launch();
  await mkdir(outDir, { recursive: true });

  const page = await browser.newPage({ viewport, deviceScaleFactor });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });

  const row = (text) =>
    page.locator('div.group').filter({ hasText: text }).first();
  // Move the mouse away, so that no row shows its hover state.
  const moveMouseAway = () => page.mouse.move(viewport.width - 1, 0);
  // Wait for the hover fades and the tooltip animations to stop first.
  const save = async (name) => {
    await page.evaluate(
      'Promise.all(document.getAnimations().map((a) => a.finished))'
    );
    captures.set(name, await page.screenshot());
  };

  await page.goto(`http://localhost:${port}/?demo`);
  await page.getByText('Work', { exact: true }).waitFor();
  await page.evaluate('document.fonts.ready');
  await moveMouseAway();
  await save('1-overview');

  await row('GitHub pull requests').hover();
  await row('GitHub pull requests')
    .locator('button:has(svg.lucide-move-right)')
    .click();
  await page.getByPlaceholder('Search folders...').waitFor();
  await save('5-move-to-folder');
  await page.keyboard.press('Escape');
  await moveMouseAway();

  await page.getByRole('button', { name: 'Scan for broken links' }).click();
  await page.getByRole('button', { name: 'Review links' }).click();
  await page.getByText(/Showing \d+ links that need review/).waitFor();
  await moveMouseAway();
  await save('3-broken-links');

  await page
    .getByRole('button', { name: 'Show all bookmarks' })
    .first()
    .click();
  await page.getByRole('button', { name: 'Review duplicates' }).click();
  await row('http://figma.com/files/recent/')
    .getByText('Duplicate', { exact: true })
    .hover();
  await page.getByRole('tooltip').first().waitFor();
  await save('4-duplicates');

  if (raw) {
    for (const [name, png] of captures) {
      await writeFile(path.join(outDir, `${name}.png`), png);
    }
  } else {
    const storePage = await browser.newPage({ viewport });
    for (const { name, capture, title, text } of STORE_SCREENSHOTS) {
      const html = await storeScreenshotHtml({
        title,
        text,
        png: captures.get(capture),
      });
      await storePage.setContent(html);
      await storePage.evaluate('document.fonts.ready');
      await storePage.screenshot({ path: path.join(outDir, `${name}.png`) });
    }
  }
} finally {
  await browser?.close();
  await server.close();
}

if (errors.length > 0) {
  console.error('The page has errors:\n' + errors.join('\n'));
  process.exit(1);
}
console.log(`Screenshots saved in ${path.relative(process.cwd(), outDir)}/`);
