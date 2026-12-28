import type { BookmarkOrFolder } from '@/types/bookmark';
import * as fc from 'fast-check';

interface BookmarkShape {
  url: string;
  dateAdded: number | undefined;
}

interface FolderShape {
  children: NodeShape[];
}

type NodeShape = BookmarkShape | FolderShape;

// The list is short, so that most trees have duplicates. Some of the URLs are
// different but open the same page.
const bookmarkUrl = fc.constantFrom(
  'https://a.com',
  'http://www.a.com/',
  'https://a.com/#top',
  'http://a.com#top',
  'https://a.com/?id=1',
  'https://b.com',
  'https://b.com/docs/',
  'http://b.com/docs',
  'chrome://settings',
  'not a url'
);

const { nodes } = fc.letrec<{ nodes: NodeShape[]; node: NodeShape }>((tie) => ({
  nodes: fc.array(tie('node'), { maxLength: 6 }),
  node: fc.oneof(
    { maxDepth: 3, withCrossShrink: true },
    fc.record<BookmarkShape>({
      url: bookmarkUrl,
      // The range is small, so that some copies have the same date.
      dateAdded: fc.option(fc.integer({ min: 1, max: 4 }), { nil: undefined }),
    }),
    fc.record<FolderShape>({ children: tie('nodes') })
  ),
}));

// Give each node a unique ID. The IDs are "0", "1", "2" and so on, in tree
// order.
function buildTree(shapes: NodeShape[]): BookmarkOrFolder[] {
  let nextId = 0;

  function build(shape: NodeShape, parentId: string | null): BookmarkOrFolder {
    const id = String(nextId++);
    if ('url' in shape) {
      return { id, title: id, parentId, ...shape };
    }
    const children = shape.children.map((child) => build(child, id));
    return { id, title: id, parentId, children };
  }

  return shapes.map((shape) => build(shape, null));
}

// A bookmark tree with nested folders, empty folders and duplicates.
export const bookmarkTree = nodes.map(buildTree);

// A set of IDs for a tree from bookmarkTree. It can contain the IDs of folders
// and IDs that are not in the tree.
export const idLookup = fc.set(fc.nat({ max: 20 }).map(String));
