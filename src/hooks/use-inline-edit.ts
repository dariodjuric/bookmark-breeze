import { useBookmarkStore } from '@/stores/bookmark-store';
import { useScanStore } from '@/stores/scan-store';
import type { BookmarkOrFolder } from '@/types/bookmark';
import { isBookmark } from '@/types/bookmark';
import { useCallback, useEffect, useRef, useState } from 'react';


interface UseInlineEditOptions {
  bookmarkOrFolder: BookmarkOrFolder;
  isRoot: boolean;
}

export function useInlineEdit({
  bookmarkOrFolder,
  isRoot,
}: UseInlineEditOptions) {
  const isEditing = useBookmarkStore(
    (state) => state.editingId === bookmarkOrFolder.id
  );
  const startEditing = useBookmarkStore((state) => state.startEditing);
  const saveEdit = useBookmarkStore((state) => state.saveEdit);
  const cancelEditing = useBookmarkStore((state) => state.cancelEditing);
  const dismissBroken = useScanStore((s) => s.dismissBroken);

  const [editTitle, setEditTitle] = useState(bookmarkOrFolder.title);
  const [editUrl, setEditUrl] = useState(
    isBookmark(bookmarkOrFolder) ? bookmarkOrFolder.url : ''
  );
  const titleInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  // The input to focus when edit mode starts. It goes back to the title after use.
  const focusFieldRef = useRef<'title' | 'url'>('title');
  const [prevIsEditing, setPrevIsEditing] = useState(false);

  // Reset values when entering edit mode (set-state-during-render pattern)
  if (isEditing && !prevIsEditing) {
    setEditTitle(bookmarkOrFolder.title);
    setEditUrl(isBookmark(bookmarkOrFolder) ? bookmarkOrFolder.url : '');
  }
  if (isEditing !== prevIsEditing) {
    setPrevIsEditing(isEditing);
  }

  // Focus input when entering edit mode
  useEffect(() => {
    if (isEditing) {
      const timer = setTimeout(() => {
        const inputRefs = { title: titleInputRef, url: urlInputRef };
        const input = inputRefs[focusFieldRef.current].current;
        focusFieldRef.current = 'title';
        if (!input) {
          return;
        }
        input.focus();
        const len = input.value.length;
        input.setSelectionRange(len, len);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isEditing]);

  const startEditingField = useCallback(
    (field: 'title' | 'url') => {
      focusFieldRef.current = field;
      startEditing(bookmarkOrFolder.id);
    },
    [bookmarkOrFolder.id, startEditing]
  );

  const handleSave = useCallback(() => {
    if (isRoot) {
      return;
    }
    // A new URL can fix a broken link, so remove the "needs review" flag.
    if (isBookmark(bookmarkOrFolder) && editUrl !== bookmarkOrFolder.url) {
      dismissBroken(bookmarkOrFolder.id);
    }
    saveEdit(bookmarkOrFolder.id, {
      title: editTitle,
      url: isBookmark(bookmarkOrFolder) ? editUrl : undefined,
    });
  }, [bookmarkOrFolder, editTitle, editUrl, isRoot, saveEdit, dismissBroken]);

  const handleCancel = useCallback(() => {
    cancelEditing();
  }, [cancelEditing]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.stopPropagation();
        handleSave();
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        handleCancel();
      }
    },
    [handleSave, handleCancel]
  );

  return {
    isEditing,
    editTitle,
    setEditTitle,
    editUrl,
    setEditUrl,
    titleInputRef,
    urlInputRef,
    startEditingField,
    handleSave,
    handleCancel,
    handleKeyDown,
  };
}
