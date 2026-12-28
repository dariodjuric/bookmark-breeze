import { getDuplicates, normalizeUrl } from '@/lib/duplicate-finder';
import { collectAllBookmarks } from '@/lib/link-checker';
import { filterTreeByIds } from '@/lib/tree-filter';
import { bookmarkTree } from '@/test/arbitraries';
import type { Bookmark, BookmarkOrFolder, Folder } from '@/types/bookmark';
import { fc, it } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

function bookmark(id: string, url: string, dateAdded?: number): Bookmark {
  return { id, title: id, url, parentId: null, dateAdded };
}

function folder(id: string, children: BookmarkOrFolder[]): Folder {
  return { id, title: id, children, parentId: null };
}

function keysOf(tree: BookmarkOrFolder[]): string[] {
  return collectAllBookmarks(tree).map((b) => normalizeUrl(b.url));
}

// The parts of a web URL. The host has no port, because a port can have a
// different meaning for http and https. The host does not start with "www.",
// because normalizeUrl removes only one "www.".
const urlParts = {
  host: fc.webAuthority().filter((host) => !/^www\./i.test(host)),
  path: fc.webPath(),
  query: fc.webQueryParameters(),
};

describe('normalizeUrl', () => {
  it.each([
    ['https://react.dev/learn', 'http://react.dev/learn'],
    ['https://www.react.dev/learn', 'https://react.dev/learn'],
    ['https://React.dev/learn', 'https://react.dev/learn'],
    ['https://react.dev/learn/', 'https://react.dev/learn'],
    ['https://react.dev/learn/#hooks', 'http://www.react.dev/learn#hooks'],
    ['https://react.dev/', 'https://react.dev'],
    ['https://react.dev:443/learn', 'https://react.dev/learn'],
  ])('gives the same key for %s and %s', (a, b) => {
    expect(normalizeUrl(a)).toBe(normalizeUrl(b));
  });

  it.each([
    ['https://example.com/?id=1', 'https://example.com/?id=2'],
    ['https://example.com/a', 'https://example.com/b'],
    ['https://example.com:8080/', 'https://example.com/'],
    ['https://docs.example.com/', 'https://example.com/'],
    ['https://react.dev/learn#hooks', 'https://react.dev/learn'],
    [
      'https://portal.azure.com/#@example.onmicrosoft.com/resource/a',
      'https://portal.azure.com/#view/Microsoft_AAD_IAM/b',
    ],
    ['chrome://settings/#search', 'chrome://settings/'],
  ])('gives different keys for %s and %s', (a, b) => {
    expect(normalizeUrl(a)).not.toBe(normalizeUrl(b));
  });

  it('keeps a URL that it cannot parse', () => {
    expect(normalizeUrl(' not a url ')).toBe('not a url');
  });

  it('does not change a URL that is not http or https', () => {
    expect(normalizeUrl('chrome://settings/#search')).toBe(
      'chrome://settings/#search'
    );
  });

  it.prop({
    ...urlParts,
    scheme: fc.constantFrom('http', 'https', 'HTTPS'),
    www: fc.constantFrom('', 'www.', 'WWW.'),
    upperCaseHost: fc.boolean(),
    slashes: fc.constantFrom('', '/', '//'),
    fragment: fc.webFragments(),
  })(
    'gives the same key for all forms of a URL that open the same page',
    ({ host, path, query, scheme, www, upperCaseHost, slashes, fragment }) => {
      const formHost = www + (upperCaseHost ? host.toUpperCase() : host);
      const form = `${scheme}://${formHost}${path}${slashes}?${query}#${fragment}`;

      expect(normalizeUrl(form)).toBe(
        normalizeUrl(`https://${host}${path}?${query}#${fragment}`)
      );
    }
  );

  it.prop({ ...urlParts, ids: fc.uniqueArray(fc.nat(), { minLength: 2 }) })(
    'gives a different key for each query',
    ({ host, path, ids }) => {
      const keys = ids.map((id) =>
        normalizeUrl(`https://${host}${path}?id=${id}`)
      );

      expect(new Set(keys).size).toBe(ids.length);
    }
  );

  it.prop({ ...urlParts, ids: fc.uniqueArray(fc.nat(), { minLength: 2 }) })(
    'gives a different key for each fragment',
    ({ host, path, query, ids }) => {
      const keys = ids.map((id) =>
        normalizeUrl(`https://${host}${path}?${query}#/page/${id}`)
      );

      expect(new Set(keys).size).toBe(ids.length);
    }
  );

  it.prop([fc.string()])(
    'accepts all text and ignores spaces around it',
    (text) => {
      expect(normalizeUrl(`  ${text}  `)).toBe(normalizeUrl(text));
    }
  );
});

describe('getDuplicates', () => {
  it('finds no duplicates when all URLs are different', () => {
    const tree = [
      folder('Bar', [
        bookmark('a', 'https://a.com'),
        bookmark('b', 'https://b.com'),
      ]),
    ];

    const duplicates = getDuplicates(tree);

    expect(duplicates.extraCopies.size).toBe(0);
    expect(duplicates.originalIds.size).toBe(0);
    expect(duplicates.allIds.size).toBe(0);
  });

  it('makes the oldest copy the original', () => {
    const tree = [
      folder('Bar', [
        bookmark('new', 'https://a.com', 300),
        bookmark('old', 'https://a.com', 100),
      ]),
    ];

    const duplicates = getDuplicates(tree);

    expect([...duplicates.originalIds]).toEqual(['old']);
    expect([...duplicates.extraCopies.keys()]).toEqual(['new']);
    expect(duplicates.extraCopies.get('new')?.bookmark.id).toBe('old');
  });

  it('makes a copy with no date newer than a copy with a date', () => {
    const tree = [
      folder('Bar', [
        bookmark('nodate', 'https://a.com'),
        bookmark('dated', 'https://a.com', 500),
      ]),
    ];

    expect([...getDuplicates(tree).originalIds]).toEqual(['dated']);
  });

  it('makes the first copy in the tree the original when the dates are the same', () => {
    const tree = [
      folder('Bar', [
        bookmark('first', 'https://a.com', 100),
        bookmark('second', 'https://a.com', 100),
      ]),
    ];

    expect([...getDuplicates(tree).originalIds]).toEqual(['first']);
  });

  it('finds copies in different folders and gives the folder path of the original', () => {
    const tree = [
      folder('Bar', [bookmark('copy', 'https://www.a.com/', 200)]),
      folder('Other', [folder('Dev', [bookmark('orig', 'http://a.com', 100)])]),
    ];

    const original = getDuplicates(tree).extraCopies.get('copy');

    expect(original?.bookmark.id).toBe('orig');
    expect(original?.folderPath).toEqual(['Other', 'Dev']);
  });

  it('puts the originals and the extra copies in allIds', () => {
    const tree = [
      folder('Bar', [
        bookmark('a1', 'https://a.com', 1),
        bookmark('a2', 'https://a.com', 2),
        bookmark('a3', 'https://a.com', 3),
        bookmark('unique', 'https://b.com'),
      ]),
    ];

    const duplicates = getDuplicates(tree);

    expect([...duplicates.allIds].sort()).toEqual(['a1', 'a2', 'a3']);
    expect(duplicates.extraCopies.size).toBe(2);
  });

  it('gives the same result object for the same tree', () => {
    const tree = [folder('Bar', [bookmark('a', 'https://a.com')])];

    expect(getDuplicates(tree)).toBe(getDuplicates(tree));
  });

  it('calculates a new result for a new tree', () => {
    const tree = [folder('Bar', [bookmark('a', 'https://a.com')])];
    const changedTree = [
      folder('Bar', [
        bookmark('a', 'https://a.com', 1),
        bookmark('b', 'https://a.com', 2),
      ]),
    ];

    expect(getDuplicates(tree).extraCopies.size).toBe(0);
    expect(getDuplicates(changedTree).extraCopies.size).toBe(1);
  });

  it.prop([bookmarkTree])(
    'finds all bookmarks that have the same key as a different bookmark',
    (tree) => {
      const keys = keysOf(tree);
      const expected = collectAllBookmarks(tree)
        .filter((_, i) => keys.indexOf(keys[i]) !== keys.lastIndexOf(keys[i]))
        .map((b) => b.id);

      expect([...getDuplicates(tree).allIds].sort()).toEqual(expected.sort());
    }
  );

  it.prop([bookmarkTree])(
    'makes each duplicate an original or an extra copy, but not the two',
    (tree) => {
      const { allIds, originalIds, extraCopies } = getDuplicates(tree);

      expect([...originalIds, ...extraCopies.keys()].sort()).toEqual(
        [...allIds].sort()
      );
    }
  );

  it.prop([bookmarkTree])(
    'gives each extra copy an original that has the same key and is not newer',
    (tree) => {
      const { extraCopies, originalIds } = getDuplicates(tree);
      const bookmarks = collectAllBookmarks(tree);

      for (const [id, { bookmark: original }] of extraCopies) {
        const copy = bookmarks.find((b) => b.id === id)!;
        const copyDate = copy.dateAdded ?? Infinity;
        const originalDate = original.dateAdded ?? Infinity;

        expect(originalIds).toContain(original.id);
        expect(normalizeUrl(original.url)).toBe(normalizeUrl(copy.url));
        expect(originalDate).toBeLessThanOrEqual(copyDate);
        if (originalDate === copyDate) {
          expect(bookmarks.indexOf(original)).toBeLessThan(
            bookmarks.indexOf(copy)
          );
        }
      }
    }
  );

  it.prop([bookmarkTree])(
    'keeps one copy of each URL when the user deletes all extra copies',
    (tree) => {
      const { extraCopies } = getDuplicates(tree);
      const idsToKeep = collectAllBookmarks(tree)
        .map((b) => b.id)
        .filter((id) => !extraCopies.has(id));

      const cleanTree = filterTreeByIds(tree, new Set(idsToKeep));

      expect(keysOf(cleanTree).sort()).toEqual(
        [...new Set(keysOf(tree))].sort()
      );
    }
  );
});
