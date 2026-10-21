import { collectAllBookmarks } from '@/lib/link-checker';
import type { BookmarkOrFolder } from '@/types/bookmark';
import { isBookmark, isFolder } from '@/types/bookmark';

// A Set or a Map of bookmark IDs.
interface IdLookup {
  has: (id: string) => boolean;
}

// Count only the IDs that are still in the tree. The user can delete a
// bookmark, and then its ID can stay in the lookup.
export function countBookmarksByIds(
  tree: BookmarkOrFolder[],
  ids: IdLookup
): number {
  return collectAllBookmarks(tree).filter((b) => ids.has(b.id)).length;
}

// Keep the bookmarks with an ID in the lookup and the folders that contain
// them. Remove all other nodes.
export function filterTreeByIds(
  tree: BookmarkOrFolder[],
  ids: IdLookup
): BookmarkOrFolder[] {
  const result: BookmarkOrFolder[] = [];
  for (const node of tree) {
    if (isBookmark(node)) {
      if (ids.has(node.id)) {
        result.push(node);
      }
    } else if (isFolder(node)) {
      const children = filterTreeByIds(node.children, ids);
      if (children.length > 0) {
        result.push({ ...node, children });
      }
    }
  }
  return result;
}
