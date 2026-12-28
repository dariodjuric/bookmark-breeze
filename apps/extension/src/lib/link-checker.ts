import type { Bookmark, BookmarkOrFolder } from '@/types/bookmark';
import { isBookmark, isFolder } from '@/types/bookmark';

export async function requestHostPermission(): Promise<boolean> {
  return chrome.permissions.request({ origins: ['<all_urls>'] });
}

export function collectAllBookmarks(tree: BookmarkOrFolder[]): Bookmark[] {
  const result: Bookmark[] = [];
  for (const node of tree) {
    if (isBookmark(node)) {
      result.push(node);
    } else if (isFolder(node)) {
      result.push(...collectAllBookmarks(node.children));
    }
  }
  return result;
}

// Chrome does not let extensions read the Chrome Web Store, even with access to
// all sites. The request always fails, and that says nothing about the link.
function isWebStoreUrl({ hostname, pathname }: URL): boolean {
  return (
    hostname === 'chromewebstore.google.com' ||
    (hostname === 'chrome.google.com' && pathname.startsWith('/webstore'))
  );
}

function isCheckableUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !isWebStoreUrl(parsed)
    );
  } catch {
    return false;
  }
}

// The site refuses the request, but the page can still exist: login needed
// (401), payment needed (402), blocked (403) or too many requests (429). Many
// sites give these to automated requests and open correctly in a tab.
const REFUSED_STATUSES = [401, 402, 403, 429];

function isBrokenStatus(status: number): boolean {
  return status >= 400 && !REFUSED_STATUSES.includes(status);
}

// A link is broken when the site responds with an error status, for example 404
// (not found), or gives no response, because of a network error (for example,
// the domain does not exist) or a timeout.
async function isBrokenLink(
  url: string,
  signal: AbortSignal
): Promise<boolean> {
  if (!isCheckableUrl(url)) {
    return false;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  // Merge the per-request timeout signal with the caller's cancellation signal
  // so the fetch aborts if either the timeout fires or the scan is cancelled.
  const combinedSignal = AbortSignal.any([controller.signal, signal]);

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: combinedSignal,
      redirect: 'follow',
    });
    return isBrokenStatus(response.status);
  } catch {
    return true;
  } finally {
    clearTimeout(timer);
  }
}

interface ScanOptions {
  onProgress: (checked: number, total: number) => void;
  onBrokenFound: (bookmarkId: string) => void;
  signal: AbortSignal;
}

export async function scanBookmarks(
  bookmarks: Bookmark[],
  { onProgress, onBrokenFound, signal }: ScanOptions
): Promise<void> {
  const batchSize = 5;
  let checked = 0;
  const total = bookmarks.length;

  for (let i = 0; i < total; i += batchSize) {
    if (signal.aborted) {
      return;
    }

    const batch = bookmarks.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map(async (bookmark) => {
        if (signal.aborted) {
          return;
        }
        const isBroken = await isBrokenLink(bookmark.url, signal);
        // A cancelled scan also makes the request fail. That says nothing
        // about the link.
        if (isBroken && !signal.aborted) {
          onBrokenFound(bookmark.id);
        }
      })
    );

    if (signal.aborted) {
      return;
    }

    checked += results.length;
    onProgress(checked, total);
  }
}
