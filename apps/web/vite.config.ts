import { defineConfig } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // The extension dev server uses port 5173.
  server: {
    port: 3180,
    strictPort: true,
  },
  // Without this, the build fails with "Cannot read properties of undefined"
  // when Vite puts the font paths from styles.css into the page. The CSS is
  // imported as text (`?inline`), and Vite loses track of files in public/
  // when the browser build and the server build each get their own config.
  builder: { sharedConfigBuild: true },
  plugins: [
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    tailwindcss(),
    tanstackStart({
      // The pages are the same for every visitor, so the build makes them as
      // static HTML files. Cloudflare then serves them without running the Worker.
      prerender: { enabled: true, crawlLinks: true, failOnError: true },
    }),
    viteReact(),
  ],
});
