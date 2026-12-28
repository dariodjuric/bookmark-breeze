import { collectAllBookmarks, scanBookmarks } from '@/lib/link-checker';
import type { Bookmark, BookmarkOrFolder } from '@/types/bookmark';
import { fc, it } from '@fast-check/vitest';
import { afterEach, describe, expect, vi } from 'vitest';

function bookmark(id: string, url = `https://${id}.com`): Bookmark {
  return { id, title: id, url, parentId: null };
}

// Each URL gets the status in the list. A URL that has no status makes fetch
// fail, the same as a network error.
function stubFetch(statusByUrl: Record<string, number | undefined>) {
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

// The site never responds. The request ends only when the signal aborts it.
function stubHangingFetch() {
  const fetchMock = vi.fn(
    (_url: string, { signal }: { signal: AbortSignal }) =>
      new Promise<Response>((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason));
      })
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.useRealTimers();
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
  it('marks the links that give an error status as broken', async () => {
    stubFetch({
      'https://ok.com': 200,
      'https://missing.com': 404,
      'https://gone.com': 410,
      'https://error.com': 500,
    });
    const onBrokenFound = vi.fn();

    const ids = ['ok', 'missing', 'gone', 'error'];
    await scanBookmarks(
      ids.map((id) => bookmark(id)),
      {
        onProgress: vi.fn(),
        onBrokenFound,
        signal: new AbortController().signal,
      }
    );

    expect(onBrokenFound.mock.calls).toEqual([
      ['missing'],
      ['gone'],
      ['error'],
    ]);
  });

  it.each([401, 402, 403, 429])(
    'does not mark a link when the site refuses the request with a %i status',
    async (status) => {
      stubFetch({ 'https://refused.com': status });
      const onBrokenFound = vi.fn();

      await scanBookmarks([bookmark('refused')], {
        onProgress: vi.fn(),
        onBrokenFound,
        signal: new AbortController().signal,
      });

      expect(onBrokenFound).not.toHaveBeenCalled();
    }
  );

  it('marks a link as broken when the request fails', async () => {
    stubFetch({});
    const onBrokenFound = vi.fn();

    await scanBookmarks([bookmark('dead')], {
      onProgress: vi.fn(),
      onBrokenFound,
      signal: new AbortController().signal,
    });

    expect(onBrokenFound.mock.calls).toEqual([['dead']]);
  });

  it('marks a link as broken when the site does not respond in 8 seconds', async () => {
    vi.useFakeTimers();
    stubHangingFetch();
    const onBrokenFound = vi.fn();

    const scan = scanBookmarks([bookmark('slow')], {
      onProgress: vi.fn(),
      onBrokenFound,
      signal: new AbortController().signal,
    });
    await vi.advanceTimersByTimeAsync(7999);
    expect(onBrokenFound).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await scan;

    expect(onBrokenFound.mock.calls).toEqual([['slow']]);
  });

  it('does not mark the links that it checks when the user cancels the scan', async () => {
    const fetchMock = stubHangingFetch();
    const controller = new AbortController();
    const onBrokenFound = vi.fn();

    const scan = scanBookmarks([bookmark('a'), bookmark('b')], {
      onProgress: vi.fn(),
      onBrokenFound,
      signal: controller.signal,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    controller.abort();
    await scan;

    expect(onBrokenFound).not.toHaveBeenCalled();
  });

  it('does not check or mark a URL that is not http or https', async () => {
    const fetchMock = stubFetch({});
    const onBrokenFound = vi.fn();

    await scanBookmarks([bookmark('settings', 'chrome://settings')], {
      onProgress: vi.fn(),
      onBrokenFound,
      signal: new AbortController().signal,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBrokenFound).not.toHaveBeenCalled();
  });

  it.each([
    'https://chromewebstore.google.com/detail/some-extension/abc',
    'https://chrome.google.com/webstore/devconsole/abc',
    'https://chrome.google.com/webstore',
  ])('does not check or mark the Chrome Web Store page %s', async (url) => {
    const fetchMock = stubFetch({});
    const onBrokenFound = vi.fn();

    await scanBookmarks([bookmark('store', url)], {
      onProgress: vi.fn(),
      onBrokenFound,
      signal: new AbortController().signal,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBrokenFound).not.toHaveBeenCalled();
  });

  it.each([
    'https://chrome.google.com/other',
    'https://www.google.com/webstore',
    'https://chromewebstore.google.com.example.com/',
  ])('checks %s, which is not in the Chrome Web Store', async (url) => {
    stubFetch({ [url]: 404 });
    const onBrokenFound = vi.fn();

    await scanBookmarks([bookmark('page', url)], {
      onProgress: vi.fn(),
      onBrokenFound,
      signal: new AbortController().signal,
    });

    expect(onBrokenFound.mock.calls).toEqual([['page']]);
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

  // null: the request fails.
  it.prop([
    fc.array(fc.constantFrom(200, 399, 400, 403, 404, 599, null), {
      maxLength: 17,
    }),
  ])(
    'checks each link one time and marks only the broken ones',
    async (statuses) => {
      const bookmarks = statuses.map((_, i) => bookmark(`link${i}`));
      const fetchMock = stubFetch(
        Object.fromEntries(
          bookmarks.map((b, i) => [b.url, statuses[i] ?? undefined])
        )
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
          .filter((_, i) => ![200, 399, 403].includes(statuses[i] ?? 0))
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
