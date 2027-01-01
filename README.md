# Bookmark Breeze

A Chrome extension bookmark manager built with React, Vite, and Tailwind CSS.

## Repository

This is a pnpm and Turborepo monorepo with two apps:

- `apps/extension`: the Chrome extension.
- `apps/web`: the website at https://bookmarkbreeze.amplify.hr, a TanStack Start site on Cloudflare Workers.

Run `pnpm install` one time at the root. The commands below run from the root.

## Development

### Prerequisites

- Node.js 22.12+
- pnpm

### Setup

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev
```

### Loading the Extension in Chrome

1. Run `pnpm build` to create the production build
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the `apps/extension/dist/` folder from this project

For development with hot reload:

1. Run `pnpm dev` to start the dev server
2. Load the `apps/extension/dist/` folder as an unpacked extension
3. Changes will automatically rebuild

### Demo data for screenshots

To take screenshots for the Chrome Web Store, use demo mode:

1. Run `pnpm dev`
2. Open `http://localhost:5173/?demo` in a usual browser tab

Demo mode shows sample bookmarks from `apps/extension/src/demo/demo-bookmarks.ts`, not your real bookmarks. The data has duplicates and links that the broken link scan finds. Changes stay in memory and go away when you reload the page. Demo mode is only in the dev server. The production build does not include it.

Use a 1280x800 window, which is the size that the Chrome Web Store asks for.

To take the store screenshots automatically, run `pnpm screenshots`. The script starts its own dev server on port 5199, opens demo mode in a headless browser, adds a caption above each screenshot and saves the images in `apps/extension/screenshots/`. The captions and their order are in `apps/extension/scripts/store-screenshot.mjs`. You can keep `pnpm dev` running at the same time. Before the first run, download the browser with `pnpm --filter bookmark-breeze-extension exec playwright install --only-shell chromium`.

### Available Commands

```bash
pnpm dev          # Start the extension dev server with HMR
pnpm dev:web      # Start the website dev server on port 3180
pnpm build        # Build both apps with turbo
pnpm build:extension  # Build only the extension
pnpm test         # Run the unit tests
pnpm typecheck    # Type check both apps
pnpm lint         # ESLint for the extension, Prettier check for the website
pnpm screenshots  # Save Chrome Web Store screenshots with captions in apps/extension/screenshots/
pnpm format       # Format code with Prettier
```

### Tests

The unit tests use Vitest. Some of them are property-based tests that use [fast-check](https://fast-check.dev/) through `@fast-check/vitest`. A property-based test gives a rule, for example "the filtered tree has no empty folders", and fast-check tries the rule with 100 random inputs. The generators for random bookmark trees are in `apps/extension/src/test/arbitraries.ts`.

When a property fails, fast-check makes the input as small as possible and prints it with a seed and a path. To run the same input again, give them as the second argument: `it.prop([bookmarkTree], { seed, path })`. Then add the input as a usual example test, so that each run checks it.

### Website

Cloudflare Workers hosts the website, as the Worker `bookmark-breeze-web` (see `apps/web/wrangler.jsonc`). To deploy from your machine, run `pnpm --filter bookmark-breeze-web run deploy` at the repository root. You need Node 24. The cache headers are in `apps/web/public/_headers`. The links and the support email address are in `apps/web/src/site.ts`. The carousel screenshots are WebP files in `apps/web/public/screenshots/`, cropped to the part the carousel shows, at 720, 1280 and 2560 pixels wide. Run `pnpm --filter bookmark-breeze-web screenshots` to make them again. It takes its own screenshots, without the captions of the store screenshots. It needs `cwebp` (`brew install webp`).

After a deploy that changes the content, run `pnpm --filter bookmark-breeze-web indexnow` to tell Bing and the other IndexNow search engines. Do not remove the verification files in `apps/web/public/` (`google*.html`, `BingSiteAuth.xml` and the IndexNow key file `196da0cc2c8f17aec07a6cdb6849d318.txt`) or the `msvalidate.01` meta tag, or Search Console, Bing Webmaster Tools and IndexNow stop working.

## Releasing

Releases are handled by `apps/extension/make-release.sh`, which bumps the version, commits, tags, and builds the packaged zip.

1. Commit or stash all changes — the script aborts if the working directory is not clean.
2. Run the script with the version bump type:

   ```bash
   pnpm release patch   # or minor, or major
   ```

   This will:
   - Bump the version in `apps/extension/package.json` and `apps/extension/manifest.json`
   - Commit the bump as `Release vX.Y.Z` and create a `vX.Y.Z` git tag
   - Run `pnpm zip`, which builds the extension (`pnpm build`) and packages `apps/extension/dist/` into `apps/extension/package.zip`

3. Push the commit and tag:

   ```bash
   git push && git push --tags
   ```

4. Upload `apps/extension/package.zip` to the Chrome Web Store.

You do not need to run `pnpm build` or `pnpm zip` yourself — `make-release.sh` runs the build as part of packaging.

## Tech Stack

- React 18
- Vite with [@crxjs/vite-plugin](https://crxjs.dev/vite-plugin)
- Tailwind CSS 4
- shadcn/ui components
- TypeScript

## License

MIT
