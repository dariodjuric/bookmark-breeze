import { defineConfig } from 'vite';
import { nitro } from 'nitro/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// How long browsers and the CDN keep the files in public/. The names of these
// files do not change when their content changes, so they are not kept
// forever, except the fonts. Give a font file a new name when you change it.
const DAY = 60 * 60 * 24;
const staticFile = {
  headers: {
    'cache-control': `public, max-age=${DAY}, stale-while-revalidate=${7 * DAY}`,
  },
};

export default defineConfig({
  // The extension dev server uses port 5173.
  server: {
    port: 3180,
    strictPort: true,
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      // The pages are the same for every visitor, so the build makes them as
      // static HTML files. The CDN then serves them without a function call.
      prerender: { enabled: true, crawlLinks: true, failOnError: true },
    }),
    nitro({
      routeRules: {
        '/fonts/**': {
          headers: {
            'cache-control': 'public, max-age=31536000, immutable',
          },
        },
        '/screenshots/**': staticFile,
        '/leaves/**': staticFile,
        '/app-icon.webp': staticFile,
      },
    }),
    viteReact(),
  ],
});
