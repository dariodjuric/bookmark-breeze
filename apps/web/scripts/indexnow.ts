// Tells IndexNow search engines (Bing, Yandex, Seznam, Naver and others)
// that the site's pages changed. Run it after a deploy that changes content:
//   pnpm --filter bookmark-breeze-web indexnow
// The key file public/<KEY>.txt must be live on the site first.

const HOST = 'bookmarkbreeze.amplify.hr';
const KEY = '196da0cc2c8f17aec07a6cdb6849d318';
const PATHS = ['/'];

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: `https://${HOST}/${KEY}.txt`,
    urlList: PATHS.map((path) => `https://${HOST}${path}`),
  }),
});

console.log(`IndexNow: ${response.status} ${response.statusText}`);
if (!response.ok) {
  console.log(await response.text());
  process.exit(1);
}

export {};
