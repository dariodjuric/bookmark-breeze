import { getDuplicates } from '@/lib/duplicate-finder';
import { useBookmarkStore } from '@/stores/bookmark-store';

export function useDuplicates() {
  return useBookmarkStore((state) => getDuplicates(state.bookmarksOrFolders));
}
