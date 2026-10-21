import {
  demoBookmarksBar,
  demoMobileBookmarks,
  demoOtherBookmarks,
  type DemoNode,
} from './demo-bookmarks';

type TreeNode = chrome.bookmarks.BookmarkTreeNode;

const DAY_MS = 24 * 60 * 60 * 1000;

// The time that the fake link check waits for each URL. With this delay, the
// scan takes some seconds, so you can take a screenshot of the progress bar.
const LINK_CHECK_DELAY_MS = 400;

let nextId = 100;
const brokenUrls = new Set<string>();

function buildNodes(nodes: DemoNode[], parentId: string): TreeNode[] {
  return nodes.map((node, index) => {
    const id = String(nextId++);
    if ('url' in node) {
      if (node.broken) {
        brokenUrls.add(node.url);
      }
      return {
        id,
        parentId,
        index,
        title: node.title,
        url: node.url,
        dateAdded: Date.now() - node.daysAgo * DAY_MS,
        syncing: false,
      };
    }
    return {
      id,
      parentId,
      index,
      title: node.title,
      children: buildNodes(node.children, id),
      syncing: false,
    };
  });
}

function buildRootFolder(id: string, title: string, nodes: DemoNode[]) {
  return {
    id,
    parentId: '0',
    index: Number(id) - 1,
    title,
    children: buildNodes(nodes, id),
    syncing: false,
  };
}

const root: TreeNode = {
  id: '0',
  title: '',
  syncing: false,
  children: [
    buildRootFolder('1', 'Bookmarks bar', demoBookmarksBar),
    buildRootFolder('2', 'Other bookmarks', demoOtherBookmarks),
    buildRootFolder('3', 'Mobile bookmarks', demoMobileBookmarks),
  ],
};

function findNode(id: string, node: TreeNode = root): TreeNode | null {
  if (node.id === id) {
    return node;
  }
  for (const child of node.children ?? []) {
    const found = findNode(id, child);
    if (found) {
      return found;
    }
  }
  return null;
}

function getNode(id: string): TreeNode {
  const node = findNode(id);
  if (!node) {
    throw new Error(`Bookmark ${id} not found`);
  }
  return node;
}

function getFolder(id: string): TreeNode & { children: TreeNode[] } {
  const node = getNode(id);
  if (!node.children) {
    throw new Error(`Bookmark ${id} is not a folder`);
  }
  return node as TreeNode & { children: TreeNode[] };
}

function reindex(folder: TreeNode) {
  folder.children?.forEach((child, index) => {
    child.index = index;
  });
}

// Remove the node from its parent folder and return the parent folder.
function detach(id: string) {
  const node = getNode(id);
  const parent = getFolder(node.parentId!);
  parent.children.splice(parent.children.indexOf(node), 1);
  reindex(parent);
  return { node, parent };
}

function copy<T>(value: T): T {
  return structuredClone(value);
}

function noopEvent() {
  return { addListener: () => {}, removeListener: () => {} };
}

const bookmarks = {
  getTree: async () => [copy(root)],

  getChildren: async (id: string) => copy(getFolder(id).children),

  create: async ({
    parentId = '2',
    index,
    title = '',
    url,
  }: chrome.bookmarks.CreateDetails) => {
    const parent = getFolder(parentId);
    const node: TreeNode = {
      id: String(nextId++),
      parentId,
      title,
      syncing: false,
      dateAdded: Date.now(),
      ...(url ? { url } : { children: [] }),
    };
    parent.children.splice(index ?? parent.children.length, 0, node);
    reindex(parent);
    return copy(node);
  },

  update: async (id: string, changes: chrome.bookmarks.UpdateChanges) => {
    const node = getNode(id);
    if (changes.title !== undefined) {
      node.title = changes.title;
    }
    if (changes.url !== undefined && node.url !== undefined) {
      node.url = changes.url;
    }
    return copy(node);
  },

  remove: async (id: string) => {
    detach(id);
  },

  removeTree: async (id: string) => {
    detach(id);
  },

  move: async (id: string, destination: chrome.bookmarks.MoveDestination) => {
    const oldParentId = getNode(id).parentId;
    const oldIndex = getNode(id).index ?? 0;
    const { node } = detach(id);
    const parentId = destination.parentId ?? oldParentId!;
    const parent = getFolder(parentId);
    let index = destination.index ?? parent.children.length;
    // Chrome counts the index before it removes the node. Do the same.
    if (parentId === oldParentId && index > oldIndex) {
      index -= 1;
    }
    node.parentId = parentId;
    parent.children.splice(index, 0, node);
    reindex(parent);
    return copy(node);
  },

  onCreated: noopEvent(),
  onChanged: noopEvent(),
  onRemoved: noopEvent(),
  onMoved: noopEvent(),
  onChildrenReordered: noopEvent(),
  onImportEnded: noopEvent(),
};

const storedItems: Record<string, unknown> = {};

const storage = {
  local: {
    get: async (keys: string[]) =>
      Object.fromEntries(
        keys
          .filter((key) => key in storedItems)
          .map((key) => [key, storedItems[key]])
      ),
    set: async (items: Record<string, unknown>) => {
      Object.assign(storedItems, items);
    },
  },
};

const permissions = {
  request: async () => true,
};

// The link check sends a request to each bookmark. Give a 404 for the broken
// demo URLs and a 200 for all other external URLs. Send requests to this
// page's own origin (the Vite dev server) to the real fetch.
function installFakeFetch() {
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (new URL(url, location.href).origin === location.origin) {
      return realFetch(input, init);
    }
    await new Promise((resolve) => setTimeout(resolve, LINK_CHECK_DELAY_MS));
    return new Response(null, { status: brokenUrls.has(url) ? 404 : 200 });
  };
}

// Replace the Chrome extension APIs with in-memory fakes that hold the demo
// bookmarks. The changes that you make in demo mode stay in memory and go
// away when you reload the page.
export function installFakeChrome() {
  Object.defineProperty(globalThis, 'chrome', {
    value: { bookmarks, storage, permissions },
    configurable: true,
    writable: true,
  });
  installFakeFetch();
}
