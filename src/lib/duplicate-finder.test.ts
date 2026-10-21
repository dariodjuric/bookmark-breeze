import { getDuplicates, normalizeUrl } from '@/lib/duplicate-finder';
import type { Bookmark, BookmarkOrFolder, Folder } from '@/types/bookmark';
import { describe, expect, it } from 'vitest';

function bookmark(id: string, url: string, dateAdded?: number): Bookmark {
  return { id, title: id, url, parentId: null, dateAdded };
}

function folder(id: string, children: BookmarkOrFolder[]): Folder {
  return { id, title: id, children, parentId: null };
}

describe('normalizeUrl', () => {
  it.each([
    ['https://react.dev/learn', 'http://react.dev/learn'],
    ['https://www.react.dev/learn', 'https://react.dev/learn'],
    ['https://React.dev/learn', 'https://react.dev/learn'],
    ['https://react.dev/learn/', 'https://react.dev/learn'],
    ['https://react.dev/learn#hooks', 'https://react.dev/learn'],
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
  ])('gives different keys for %s and %s', (a, b) => {
    expect(normalizeUrl(a)).not.toBe(normalizeUrl(b));
  });

  it('keeps a URL that it cannot parse', () => {
    expect(normalizeUrl(' not a url ')).toBe('not a url');
  });

  it('removes only the fragment from a URL that is not http or https', () => {
    expect(normalizeUrl('chrome://settings/#search')).toBe(
      'chrome://settings/'
    );
  });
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
});
