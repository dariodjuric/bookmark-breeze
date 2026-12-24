import { collectAllBookmarks, scanBookmarks } from '@/lib/link-checker';
import type { Bookmark, BookmarkOrFolder } from '@/types/bookmark';
import { fc, it } from '@fast-check/vitest';
import { afterEach, describe, expect, vi } from 'vitest';

function bookmark(id: string, url = `https://${id}.com`): Bookmark {
  return { id, title: id, url, parentId: null };
}

// Each URL gets the status in the list. A URL that is not in the list makes
// fetch fail, the same as a network error.
function stubFetch(statusByUrl: Record<string, number>) {
  const fetchMock = vi.fn(async (url: string) => {
    const status = statusByUrl[url];
    if (status === undefined) {
      throw new TypeError('Failed to fetch');
    }
    return new Response(null, { status });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('collectAllBookmarks', () => {
  it('gets the bookmarks from all folder levels in tree order', () => {
    const tree: BookmarkOrFolder[] = [
      {
        id: 'bar',
        title: 'bar',
        parentId: null,
        children: [
          bookmark('a'),
          {
            id: 'dev',
            title: 'dev',
            parentId: 'bar',
            children: [bookmark('b')],
          },
        ],
      },
      bookmark('c'),
    ];

    expect(collectAllBookmarks(tree).map((b) => b.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('scanBookmarks', () => {
  it('marks only the links that give a 404 status as broken', async () => {
    stubFetch({
      'https://ok.com': 200,
      'https://gone.com': 404,
      'https://error.com': 500,
    });
    const onBrokenFound = vi.fn();

    await scanBookmarks([bookmark('ok'), bookmark('gone'), bookmark('error')], {
      onProgress: vi.fn(),
      onBrokenFound,
      signal: new AbortController().signal,
    });

    expect(onBrokenFound.mock.calls).toEqual([['gone']]);
  });

  it('does not mark a link as broken when the request fails', async () => {
    stubFetch({});
    const onBrokenFound = vi.fn();

    await scanBookmarks([bookmark('offline')], {
      onProgress: vi.fn(),
      onBrokenFound,
      signal: new AbortController().signal,
    });

    expect(onBrokenFound).not.toHaveBeenCalled();
  });

  it('does not send a request for a URL that is not http or https', async () => {
    const fetchMock = stubFetch({});

    await scanBookmarks([bookmark('settings', 'chrome://settings')], {
      onProgress: vi.fn(),
      onBrokenFound: vi.fn(),
      signal: new AbortController().signal,
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports the progress after each batch of five links', async () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    stubFetch(Object.fromEntries(ids.map((id) => [`https://${id}.com`, 200])));
    const onProgress = vi.fn();

    await scanBookmarks(
      ids.map((id) => bookmark(id)),
      {
        onProgress,
        onBrokenFound: vi.fn(),
        signal: new AbortController().signal,
      }
    );

    expect(onProgress.mock.calls).toEqual([
      [5, 7],
      [7, 7],
    ]);
  });

  it.prop([fc.array(fc.constantFrom(200, 404, 500), { maxLength: 17 })])(
    'checks each link one time for all numbers of links',
    async (statuses) => {
      const bookmarks = statuses.map((_, i) => bookmark(`link${i}`));
      const fetchMock = stubFetch(
        Object.fromEntries(bookmarks.map((b, i) => [b.url, statuses[i]]))
      );
      const onProgress = vi.fn();
      const onBrokenFound = vi.fn();

      await scanBookmarks(bookmarks, {
        onProgress,
        onBrokenFound,
        signal: new AbortController().signal,
      });

      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(
        bookmarks.map((b) => b.url)
      );
      expect(onBrokenFound.mock.calls.map(([id]) => id).sort()).toEqual(
        bookmarks
          .filter((_, i) => statuses[i] === 404)
          .map((b) => b.id)
          .sort()
      );
      if (bookmarks.length > 0) {
        expect(onProgress).toHaveBeenLastCalledWith(
          bookmarks.length,
          bookmarks.length
        );
      }
    }
  );

  it('sends no requests when the scan is cancelled before it starts', async () => {
    const fetchMock = stubFetch({ 'https://a.com': 404 });
    const controller = new AbortController();
    controller.abort();
    const onProgress = vi.fn();

    await scanBookmarks([bookmark('a')], {
      onProgress,
      onBrokenFound: vi.fn(),
      signal: controller.signal,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onProgress).not.toHaveBeenCalled();
  });
});
