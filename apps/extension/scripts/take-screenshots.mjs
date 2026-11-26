// Take the Chrome Web Store screenshots from demo mode and save them in the
// "screenshots" folder. Run it with "pnpm screenshots".
//
// Options:
//   --scale=2     Take the screenshots at 2x pixel density (2560x1600), for
//                 sharp images on high-density screens. The website uses them.
//   --out=folder  Save the screenshots in this folder instead.

import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const option = (name) =>
  process.argv.find((arg) => arg.startsWith(`--${name}=`))?.split('=')[1];
const outDir = path.resolve(option('out') ?? path.join(root, 'screenshots'));
const deviceScaleFactor = Number(option('scale') ?? 1);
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
    await page.screenshot({ path: path.join(outDir, `${name}.png`) });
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

  // Take the screenshot when the scan is at approximately half.
  await page.getByRole('button', { name: 'Scan for broken links' }).click();
  await page.getByText(/Scanning… 2\d\//).waitFor();
  await save('2-scanning');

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
} finally {
  await browser?.close();
  await server.close();
}

if (errors.length > 0) {
  console.error('The page has errors:\n' + errors.join('\n'));
  process.exit(1);
}
console.log(`Screenshots saved in ${path.relative(process.cwd(), outDir)}/`);
