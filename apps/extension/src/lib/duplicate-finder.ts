import type { Bookmark, BookmarkOrFolder } from '@/types/bookmark';
import { isBookmark, isFolder } from '@/types/bookmark';

export interface DuplicateCopy {
  bookmark: Bookmark;
  // Folder names from the root folder down to the parent of the bookmark.
  folderPath: string[];
}

interface DuplicateGroup {
  key: string;
  copies: DuplicateCopy[];
}

// Make a key that is the same for URLs that open the same page. The key
// ignores the scheme (http or https), "www.", the letter case of the host and
// a slash at the end of the path. The key keeps the query and the #fragment,
// because a different query or fragment can open a different page. For example,
// the Azure portal and Gmail put the address of the page in the fragment.
export function normalizeUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return url.trim();
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return parsed.href;
  }

  const host = parsed.host.replace(/^www\./, '');
  const path = parsed.pathname.replace(/\/+$/, '');
  return `${host}${path}${parsed.search}${parsed.hash}`;
}

// Find the URLs that are bookmarked more than one time. The groups and the
// copies in each group are in tree order.
function findDuplicateGroups(tree: BookmarkOrFolder[]): DuplicateGroup[] {
  const copiesByKey = new Map<string, DuplicateCopy[]>();

  function visit(nodes: BookmarkOrFolder[], folderPath: string[]) {
    for (const node of nodes) {
      if (isBookmark(node)) {
        const key = normalizeUrl(node.url);
        const copies = copiesByKey.get(key);
        const copy = { bookmark: node, folderPath };
        if (copies) {
          copies.push(copy);
        } else {
          copiesByKey.set(key, [copy]);
        }
      } else if (isFolder(node)) {
        visit(node.children, [...folderPath, node.title]);
      }
    }
  }

  visit(tree, []);

  const groups: DuplicateGroup[] = [];
  for (const [key, copies] of copiesByKey) {
    if (copies.length > 1) {
      groups.push({ key, copies });
    }
  }
  return groups;
}

// The original is the oldest copy. A copy with no date is newer than all
// copies with a date. When two dates are the same, the first copy in the tree
// is the original.
function findOriginal(copies: DuplicateCopy[]): DuplicateCopy {
  return copies.reduce((original, copy) => {
    const originalDate = original.bookmark.dateAdded ?? Infinity;
    const copyDate = copy.bookmark.dateAdded ?? Infinity;
    return copyDate < originalDate ? copy : original;
  });
}

export interface Duplicates {
  // The key is the ID of an extra copy. The value is the original of that
  // copy. The user can delete all the extra copies and keep one copy of each
  // URL.
  extraCopies: Map<string, DuplicateCopy>;
  // The IDs of the originals.
  originalIds: Set<string>;
  // The IDs of all copies: the extra copies and the originals.
  allIds: Set<string>;
}

// The cache keeps one result for each tree, so that all bookmark rows can
// read the same result.
const duplicatesCache = new WeakMap<BookmarkOrFolder[], Duplicates>();

export function getDuplicates(tree: BookmarkOrFolder[]): Duplicates {
  const cached = duplicatesCache.get(tree);
  if (cached) {
    return cached;
  }

  const extraCopies = new Map<string, DuplicateCopy>();
  const originalIds = new Set<string>();
  const allIds = new Set<string>();
  for (const group of findDuplicateGroups(tree)) {
    const original = findOriginal(group.copies);
    originalIds.add(original.bookmark.id);
    for (const copy of group.copies) {
      allIds.add(copy.bookmark.id);
      if (copy !== original) {
        extraCopies.set(copy.bookmark.id, original);
      }
    }
  }

  const duplicates = { extraCopies, originalIds, allIds };
  duplicatesCache.set(tree, duplicates);
  return duplicates;
}
