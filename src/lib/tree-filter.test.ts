import { countBookmarksByIds, filterTreeByIds } from '@/lib/tree-filter';
import type { Bookmark, BookmarkOrFolder, Folder } from '@/types/bookmark';
import { describe, expect, it } from 'vitest';

function bookmark(id: string): Bookmark {
  return { id, title: id, url: `https://${id}.com`, parentId: null };
}

function folder(id: string, children: BookmarkOrFolder[]): Folder {
  return { id, title: id, children, parentId: null };
}

const tree: BookmarkOrFolder[] = [
  folder('bar', [bookmark('a'), folder('dev', [bookmark('b'), bookmark('c')])]),
  folder('other', [bookmark('d')]),
];

describe('filterTreeByIds', () => {
  it('keeps the matching bookmarks and the folders that contain them', () => {
    const result = filterTreeByIds(tree, new Set(['b']));

    expect(result).toEqual([folder('bar', [folder('dev', [bookmark('b')])])]);
  });

  it('removes the folders that contain no matching bookmarks', () => {
    const result = filterTreeByIds(tree, new Set(['d']));

    expect(result).toEqual([folder('other', [bookmark('d')])]);
  });

  it('gives an empty tree when no IDs match', () => {
    expect(filterTreeByIds(tree, new Set(['missing']))).toEqual([]);
  });

  it('does not change the tree that it gets', () => {
    const before = structuredClone(tree);

    filterTreeByIds(tree, new Set(['a']));

    expect(tree).toEqual(before);
  });

  it('accepts a Map as the lookup', () => {
    const result = filterTreeByIds(tree, new Map([['a', true]]));

    expect(result).toEqual([folder('bar', [bookmark('a')])]);
  });
});

describe('countBookmarksByIds', () => {
  it('counts the bookmarks in the tree that have an ID in the lookup', () => {
    expect(countBookmarksByIds(tree, new Set(['a', 'c', 'd']))).toBe(3);
  });

  it('does not count IDs that are not in the tree', () => {
    expect(countBookmarksByIds(tree, new Set(['a', 'deleted']))).toBe(1);
  });

  it('does not count folders', () => {
    expect(countBookmarksByIds(tree, new Set(['bar', 'dev']))).toBe(0);
  });
});
