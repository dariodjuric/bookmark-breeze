# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Run these at the repository root.

```bash
pnpm dev          # Start the extension Vite dev server with HMR
pnpm dev:web      # Start the website dev server on port 3180
pnpm build        # Build both apps with turbo
pnpm build:extension  # Build only the extension
pnpm test         # Run the unit tests with Vitest
pnpm typecheck    # Type check both apps
pnpm screenshots  # Save captioned Chrome Web Store screenshots of demo mode in apps/extension/screenshots/
pnpm lint         # ESLint for the extension, Prettier check for the website
pnpm format       # Format code with Prettier
```

## Repository

This is a pnpm and Turborepo monorepo:

- `apps/extension` (package `bookmark-breeze-extension`): the Chrome extension.
- `apps/web` (package `bookmark-breeze-web`): the website at https://bookmarkbreeze.amplify.hr. It is a TanStack Start site with Nitro and Tailwind CSS 4, deployed to the Vercel project `bookmark-breeze-web` (root directory `apps/web`). The page follows the "Bookmark Breeze site" design in Paper. Links and the support email are in `apps/web/src/site.ts`.

## Extension architecture

The paths in this section are relative to `apps/extension`.

This is a Chrome Extension bookmark manager built with Vite, React 18, Tailwind CSS 4, and shadcn/ui components. Uses the `@crxjs/vite-plugin` for Chrome extension bundling.

### Key Files

- `manifest.json` - Chrome Extension manifest v3 configuration
- `src/types/bookmark.ts` - Core `Bookmark` interface (id, title, url, isFolder, children, parentId)
- `src/components/bookmark-tree/main-page.tsx` - Main page with state management and CRUD operations
- `src/components/bookmark-tree/bookmark-tree.tsx` - Tree container that renders nodes
- `src/components/bookmark-tree/bookmark-node.tsx` - Individual bookmark component
- `src/components/bookmark-tree/folder-node.tsx` - Folder component with expansion and children
- `src/lib/chrome-bookmarks.ts` - Chrome Bookmarks API wrapper (fetch, create, update, delete, move, sort)
- `src/components/ui/` - shadcn/ui component library
- `src/background.ts` - Extension service worker

### Chrome Bookmarks API

The extension uses the Chrome Bookmarks API directly via `src/lib/chrome-bookmarks.ts`:

- `fetchBookmarks()` - Get all bookmarks from Chrome
- `createBookmark()`, `updateBookmark()`, `deleteBookmark()`, `moveBookmark()` - CRUD operations
- `sortFolderByName()` - Sort folder contents alphabetically
- `isRootFolder()` - Check for protected root folders (IDs 0-3)

### Styling

Uses Tailwind CSS 4 with PostCSS. The `cn()` utility in `src/lib/utils.ts` combines clsx and tailwind-merge for conditional class names.

## Notes

- Uses pnpm as package manager
- Path alias `@` maps to `./src`
- Extension build output goes to `apps/extension/dist/`
- Load the unpacked extension from `apps/extension/dist/` in Chrome for testing
- Demo mode: open `http://localhost:5173/?demo` with the dev server running. `src/demo/fake-chrome.ts` replaces the Chrome APIs with in-memory fakes that hold the sample data from `src/demo/demo-bookmarks.ts`. Use it for screenshots.

## Tests

- Test files are next to the code, as `*.test.ts`. They use Vitest.
- For pure functions, add property-based tests with fast-check in addition to the example tests. Import `it` and `fc` from `@fast-check/vitest` and use `it.prop`.
- `src/test/arbitraries.ts` has the shared generators: `bookmarkTree` (nested folders, duplicates, unique IDs) and `idLookup`.
- fast-check is version 5. `fc.assert` always returns a promise, so use `it.prop` or `await` the call. Without `await`, the test ends before the property is checked.

## Code Style

- Use default exports for React components, not named exports
- Do not use barrel exports (index.ts files that re-export from other files)
