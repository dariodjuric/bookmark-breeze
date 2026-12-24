// The captions and the layout of the Chrome Web Store screenshots.

import { readFile } from 'node:fs/promises';
import { URL } from 'node:url';

// In the order of the store listing. "capture" is the name of the screenshot
// in take-screenshots.mjs.
export const STORE_SCREENSHOTS = [
  {
    name: '1-broken-links',
    capture: '3-broken-links',
    title: 'Find broken bookmarks',
    text: 'One scan shows only the links that need review',
  },
  {
    name: '2-duplicates',
    capture: '4-duplicates',
    title: 'Remove duplicate bookmarks',
    text: 'Keep the original and delete the extra copies at once',
  },
  {
    name: '3-move-to-folder',
    capture: '5-move-to-folder',
    title: 'Move bookmarks in seconds',
    text: 'Search for a folder, click it, done',
  },
  {
    name: '4-overview',
    capture: '1-overview',
    title: 'All your bookmarks in one tree',
    text: 'Search, rename, sort and drag on one page',
  },
];

// The size of the app in the image. With this scale, the crop below is in
// whole pixels.
export const APP_SCALE = 0.9375;

// The part of the 1280x800 page to show: without the header of the page and
// the empty space at the sides. The bottom goes out of the image.
const crop = { left: 48, top: 128, width: 1184, height: 672 };
const px = (value) => `${value * APP_SCALE}px`;

const dataUrl = (type, data) =>
  `data:${type};base64,${data.toString('base64')}`;
const font = async (file) =>
  dataUrl(
    'font/woff2',
    await readFile(new URL(`../../web/public/fonts/${file}`, import.meta.url))
  );

// The colors and the window frame are the same as on the website.
export async function storeScreenshotHtml({ title, text, png }) {
  return `<!doctype html>
<style>
  @font-face {
    font-family: 'Outfit';
    font-weight: 600;
    src: url('${await font('outfit-latin.woff2')}');
  }
  @font-face {
    font-family: 'DM Sans';
    font-weight: 400 700;
    src: url('${await font('dmsans-latin.woff2')}');
  }
  body {
    margin: 0;
    height: 800px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: hsl(24 70% 94%);
    color: hsl(20 15% 15%);
    text-align: center;
    -webkit-font-smoothing: antialiased;
  }
  h1 {
    margin: 32px 0 0;
    font: 600 56px/64px 'Outfit';
    letter-spacing: -0.02em;
  }
  p {
    margin: 8px 0 36px;
    font: 400 26px/36px 'DM Sans';
    color: #5b4e48;
  }
  .window {
    flex-shrink: 0;
    overflow: hidden;
    border: 1px solid hsl(30 15% 88%);
    border-radius: 16px;
    box-shadow: 0 30px 60px -20px #2c24212e, 0 8px 20px -8px #a54a0d1f;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 32px;
    padding: 0 16px;
    background: hsl(30 15% 93%);
    border-bottom: 1px solid hsl(30 15% 90%);
  }
  .bar i {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #d7d1cc;
  }
  .app {
    width: ${px(crop.width)};
    height: ${px(crop.height)};
    background: url('${dataUrl('image/png', png)}')
      -${px(crop.left)} -${px(crop.top)} no-repeat;
  }
</style>
<h1>${title}</h1>
<p>${text}</p>
<div class="window">
  <div class="bar"><i></i><i></i><i></i></div>
  <div class="app"></div>
</div>`;
}
