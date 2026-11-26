import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router';
// The CSS is small, so it goes in the HTML. The browser can then draw the page
// without a second request.
import appCss from '../styles.css?inline';
import { SITE_URL } from '../site';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#fbfaf9' },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'Bookmark Breeze' },
      { property: 'og:locale', content: 'en_US' },
      { property: 'og:image', content: `${SITE_URL}/og-image.png` },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      {
        property: 'og:image:alt',
        content:
          'Bookmark Breeze: the bookmark manager that sweeps away dead links',
      },
      { name: 'twitter:card', content: 'summary_large_image' },
      // Bing Webmaster Tools verification for https://bookmarkbreeze.amplify.hr/.
      // Do not remove it, or the site stops being verified. Google Search
      // Console uses public/google2e276c5ab6effb2e.html.
      { name: 'msvalidate.01', content: '0BBB3E26460638B037E9A97E396949FD' },
    ],
    styles: [{ children: appCss }],
    links: [
      // The fonts that the first view needs. The browser gets them at the
      // same time as the page, not after it reads the CSS.
      {
        rel: 'preload',
        href: '/fonts/outfit-latin.woff2',
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'preload',
        href: '/fonts/dmsans-latin.woff2',
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
      // Google Search shows the favicon at up to 48px and wants a size that is
      // a multiple of 48px.
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '192x192',
        href: '/favicon-192x192.png',
      },
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '48x48',
        href: '/favicon-48x48.png',
      },
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '32x32',
        href: '/favicon-32x32.png',
      },
      {
        rel: 'apple-touch-icon',
        sizes: '180x180',
        href: '/apple-touch-icon.png',
      },
    ],
  }),
  shellComponent: RootDocument,
  component: Outlet,
  notFoundComponent: NotFound,
});

function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-display text-4xl font-semibold tracking-tight">
        Page not found
      </h1>
      <a href="/" className="text-accent-foreground underline">
        Go to the front page
      </a>
    </main>
  );
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
