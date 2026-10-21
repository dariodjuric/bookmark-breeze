import {
  createBookmark,
  deleteBookmark,
  fetchBookmarks,
  isRootFolder,
  moveBookmark,
  sortFolderByName,
  updateBookmark,
} from '@/lib/chrome-bookmarks';
import {
  loadSettings,
  saveSettings,
  type Settings,
} from '@/lib/settings-storage';
import type { BookmarkOrFolder, Folder } from '@/types/bookmark';
import { isFolder } from '@/types/bookmark';
import { create } from 'zustand';

export type DropPosition = 'above' | 'below' | 'into';

export interface DropIndicator {
  targetId: string;
  position: DropPosition;
}

interface BookmarkState {
  // Core data
  bookmarksOrFolders: BookmarkOrFolder[];

  // Loading & error states
  status: 'idle' | 'loading' | 'error';
  error: string | null;

  // UI interaction states
  editingId: string | null;
  draggedBookmarkOrFolder: BookmarkOrFolder | null;
  dropIndicator: DropIndicator | null;
  hoveredId: string | null;

  // Settings
  settings: Settings;

  // Expand/collapse all
  allExpanded: boolean;
  expandCollapseVersion: number;
}

interface BookmarkActions {
  // Data loading
  openPage: () => Promise<void>;
  refreshBookmarks: () => Promise<void>;

  // Bookmark CRUD
  addFolder: (parentId: string, folderName: string) => Promise<void>;
  addBookmark: (parentId: string, title: string, url: string) => Promise<void>;
  saveEdit: (
    id: string,
    updates: { title?: string; url?: string }
  ) => Promise<void>;
  removeBookmark: (id: string) => Promise<void>;
  removeBookmarks: (ids: string[]) => Promise<void>;
  sortFolderContents: (folderId: string) => Promise<void>;

  // Editing
  startEditing: (bookmarkId: string) => void;
  cancelEditing: () => void;
  editHoveredBookmark: () => void;

  // Drag & drop
  startDragging: (bookmarkOrFolder: BookmarkOrFolder) => void;
  setDropIndicator: (indicator: DropIndicator) => void;
  commitDrop: () => Promise<void>;
  stopDragging: () => void;

  // Hover (for keyboard shortcuts)
  hoverBookmarkOrFolder: (bookmarkOrFolderId: string) => void;
  unhoverBookmarkOrFolder: () => void;

  // Move to folder
  moveToFolder: (itemId: string, targetFolderId: string) => Promise<void>;

  // Expand/collapse all
  toggleExpandAll: () => void;

  // Settings
  updateSettings: (updates: Partial<Settings>) => Promise<void>;
}

type BookmarkStore = BookmarkState & BookmarkActions;

// Helper to find a bookmark or folder by ID in the tree
const findBookmarkOrFolderById = (
  id: string,
  bookmarksOrFolders: BookmarkOrFolder[]
): BookmarkOrFolder | null => {
  for (const bookmarkOrFolder of bookmarksOrFolders) {
    if (bookmarkOrFolder.id === id) {
      return bookmarkOrFolder;
    }
    if (isFolder(bookmarkOrFolder)) {
      const found = findBookmarkOrFolderById(id, bookmarkOrFolder.children);
      if (found) {
        return found;
      }
    }
  }
  return null;
};

// Helper to check if a bookmark is a descendant of another
const isDescendant = (parent: Folder, childId: string): boolean => {
  if (parent.id === childId) {
    return true;
  }
  return parent.children.some((child) => {
    if (child.id === childId) {
      return true;
    }
    if (isFolder(child)) {
      return isDescendant(child, childId);
    }
    return false;
  });
};

// Helper to find the index of a node within its parent's children
const findIndexInParent = (
  targetId: string,
  topLevel: BookmarkOrFolder[]
): number | null => {
  for (let i = 0; i < topLevel.length; i++) {
    const node = topLevel[i];
    if (node.id === targetId) {
      return i;
    }
    if (isFolder(node)) {
      const result = findIndexInParent(targetId, node.children);
      if (result !== null) {
        return result;
      }
    }
  }
  return null;
};

export const useBookmarkStore = create<BookmarkStore>((set, get) => ({
  // Initial state
  bookmarksOrFolders: [],
  status: 'idle',
  error: null,
  editingId: null,
  draggedBookmarkOrFolder: null,
  dropIndicator: null,
  hoveredId: null,
  settings: { confirmDeletions: true },
  allExpanded: true,
  expandCollapseVersion: 0,

  // Data loading actions
  openPage: async () => {
    try {
      set({ status: 'loading', error: null });
      const data = await fetchBookmarks();
      const settings = await loadSettings().catch(() => ({
        confirmDeletions: true,
      }));
      set({ bookmarksOrFolders: data, settings, allExpanded: true, status: 'idle' });
    } catch (err) {
      set({
        status: 'error',
        error: err instanceof Error ? err.message : 'Failed to load bookmarks',
      });
    }
  },

  refreshBookmarks: async () => {
    try {
      const data = await fetchBookmarks();
      set({ bookmarksOrFolders: data });
    } catch (err) {
      console.error('Failed to refresh bookmarks:', err);
    }
  },

  // Bookmark CRUD actions
  addFolder: async (parentId, folderName) => {
    try {
      await createBookmark(parentId, folderName);
      await get().refreshBookmarks();
    } catch (err) {
      console.error('Failed to create folder:', err);
    }
  },

  addBookmark: async (parentId, title, url) => {
    try {
      await createBookmark(parentId, title, url);
      await get().refreshBookmarks();
    } catch (err) {
      console.error('Failed to create bookmark:', err);
    }
  },

  saveEdit: async (id, updates) => {
    if (isRootFolder(id)) {
      return;
    }

    try {
      await updateBookmark(id, {
        title: updates.title,
        url: updates.url,
      });
      set({ editingId: null });
      await get().refreshBookmarks();
    } catch (err) {
      console.error('Failed to update bookmark:', err);
    }
  },

  removeBookmark: async (id) => {
    if (isRootFolder(id)) {
      return;
    }

    try {
      const { bookmarksOrFolders } = get();
      const bookmarkOrFolder = findBookmarkOrFolderById(id, bookmarksOrFolders);
      if (bookmarkOrFolder) {
        await deleteBookmark(bookmarkOrFolder);
        await get().refreshBookmarks();
      }
    } catch (err) {
      console.error('Failed to delete bookmark:', err);
    }
  },

  // Delete each bookmark, then refresh one time.
  removeBookmarks: async (ids) => {
    try {
      const { bookmarksOrFolders } = get();
      for (const id of ids) {
        if (isRootFolder(id)) {
          continue;
        }
        const bookmarkOrFolder = findBookmarkOrFolderById(
          id,
          bookmarksOrFolders
        );
        if (bookmarkOrFolder) {
          await deleteBookmark(bookmarkOrFolder);
        }
      }
    } catch (err) {
      console.error('Failed to delete bookmarks:', err);
    }
    await get().refreshBookmarks();
  },

  sortFolderContents: async (folderId) => {
    try {
      await sortFolderByName(folderId);
      await get().refreshBookmarks();
    } catch (err) {
      console.error('Failed to sort folder:', err);
    }
  },

  // Editing actions
  startEditing: (bookmarkId) => {
    if (isRootFolder(bookmarkId)) {
      return;
    }
    set({ editingId: bookmarkId });
  },

  cancelEditing: () => {
    set({ editingId: null });
  },

  editHoveredBookmark: () => {
    const { hoveredId, editingId } = get();
    if (!editingId && hoveredId && !isRootFolder(hoveredId)) {
      set({ editingId: hoveredId });
    }
  },

  // Drag & drop actions
  startDragging: (bookmarkOrFolder) => {
    if (isRootFolder(bookmarkOrFolder.id)) {
      return;
    }
    set({ draggedBookmarkOrFolder: bookmarkOrFolder });
  },

  setDropIndicator: (indicator) => {
    const { draggedBookmarkOrFolder, dropIndicator } = get();
    if (!draggedBookmarkOrFolder) {
      return;
    }
    if (draggedBookmarkOrFolder.id === indicator.targetId) {
      return;
    }
    // Root folders can't be re-ordered (they live at parent "0")
    if (
      (indicator.position === 'above' || indicator.position === 'below') &&
      isRootFolder(indicator.targetId)
    ) {
      return;
    }
    // A folder can't land inside itself or its own descendants
    if (
      isFolder(draggedBookmarkOrFolder) &&
      isDescendant(draggedBookmarkOrFolder, indicator.targetId)
    ) {
      return;
    }
    // Skip redundant updates so subscribers don't churn
    if (
      dropIndicator &&
      dropIndicator.targetId === indicator.targetId &&
      dropIndicator.position === indicator.position
    ) {
      return;
    }
    set({ dropIndicator: indicator });
  },

  commitDrop: async () => {
    const { draggedBookmarkOrFolder, dropIndicator, bookmarksOrFolders } =
      get();

    set({ draggedBookmarkOrFolder: null, dropIndicator: null });

    if (!draggedBookmarkOrFolder || !dropIndicator) {
      return;
    }
    if (isRootFolder(draggedBookmarkOrFolder.id)) {
      return;
    }
    if (draggedBookmarkOrFolder.id === dropIndicator.targetId) {
      return;
    }

    try {
      if (dropIndicator.position === 'into') {
        // Append into the target folder
        await moveBookmark(draggedBookmarkOrFolder.id, {
          parentId: dropIndicator.targetId,
        });
      } else {
        const target = findBookmarkOrFolderById(
          dropIndicator.targetId,
          bookmarksOrFolders
        );
        if (!target || !target.parentId) {
          return;
        }
        const targetIndex = findIndexInParent(
          dropIndicator.targetId,
          bookmarksOrFolders
        );
        if (targetIndex === null) {
          return;
        }
        // Chrome's bookmarks.move auto-decrements the index when moving down
        // within the same parent, so the math is the same for both same- and
        // cross-parent moves: above => target's index, below => target's + 1
        const insertIndex =
          dropIndicator.position === 'above' ? targetIndex : targetIndex + 1;
        await moveBookmark(draggedBookmarkOrFolder.id, {
          parentId: target.parentId,
          index: insertIndex,
        });
      }
      await get().refreshBookmarks();
    } catch (err) {
      console.error('Failed to drop bookmark:', err);
    }
  },

  stopDragging: () => {
    set({ draggedBookmarkOrFolder: null, dropIndicator: null });
  },

  // Hover actions
  hoverBookmarkOrFolder: (bookmarkId) => {
    set({ hoveredId: bookmarkId });
  },

  unhoverBookmarkOrFolder: () => {
    set({ hoveredId: null });
  },

  // Move to folder action
  moveToFolder: async (itemId, targetFolderId) => {
    if (isRootFolder(itemId)) {
      return;
    }

    const { bookmarksOrFolders } = get();
    const item = findBookmarkOrFolderById(itemId, bookmarksOrFolders);

    if (!item) {
      return;
    }

    // Prevent moving folder into itself or its descendants
    if (isFolder(item) && isDescendant(item, targetFolderId)) {
      return;
    }

    try {
      await moveBookmark(itemId, { parentId: targetFolderId });
      await get().refreshBookmarks();
    } catch (err) {
      console.error('Failed to move bookmark:', err);
    }
  },

  // Expand/collapse all
  toggleExpandAll: () => {
    const { allExpanded, expandCollapseVersion } = get();
    set({
      allExpanded: !allExpanded,
      expandCollapseVersion: expandCollapseVersion + 1,
    });
  },

  // Settings actions
  updateSettings: async (updates) => {
    const oldSettings = get().settings;
    const newSettings = { ...oldSettings, ...updates };
    set({ settings: newSettings });
    try {
      await saveSettings(newSettings);
    } catch (err) {
      console.error('Failed to save settings:', err);
      set({ settings: oldSettings });
    }
  },
}));
