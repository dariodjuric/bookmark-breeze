import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useBookmarkKeyboardShortcuts } from '@/hooks/use-bookmark-keyboard-shortcuts';
import { useBookmarkSync } from '@/hooks/use-bookmark-sync';
import { useDuplicates } from '@/hooks/use-duplicates';
import { collectAllBookmarks } from '@/lib/link-checker';
import { countBookmarksByIds, filterTreeByIds } from '@/lib/tree-filter';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useReviewStore, type ReviewMode } from '@/stores/review-store';
import { useScanStore } from '@/stores/scan-store';
import type { BookmarkOrFolder } from '@/types/bookmark';
import { isBookmark, isFolder } from '@/types/bookmark';
import {
  Bookmark,
  ChevronsDownUp,
  ChevronsUpDown,
  ListFilter,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import BookmarkTree from './bookmark-tree';
import DeleteDialog from './dialogs/delete-dialog';
import DuplicatesCard from './duplicates-card';
import FeedbackNote from './feedback-note';
import ScanCard from './scan-card';
import SettingsCard from './settings-card';

export default function MainPage() {
  const bookmarksOrFolders = useBookmarkStore(
    (state) => state.bookmarksOrFolders
  );
  const status = useBookmarkStore((state) => state.status);
  const error = useBookmarkStore((state) => state.error);
  const openPage = useBookmarkStore((state) => state.openPage);
  const allExpanded = useBookmarkStore((state) => state.allExpanded);
  const toggleExpandAll = useBookmarkStore((state) => state.toggleExpandAll);
  const removeBookmarks = useBookmarkStore((state) => state.removeBookmarks);
  const reviewMode = useReviewStore((s) => s.reviewMode);
  const stopReview = useReviewStore((s) => s.stopReview);
  const brokenIds = useScanStore((s) => s.brokenIds);
  const duplicates = useDuplicates();

  const [search, setSearch] = useState('');
  const [isDeleteAllOpen, setDeleteAllOpen] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 200);
    return () => clearTimeout(timer);
  }, [search]);

  const query = debouncedSearch.trim().toLowerCase();

  // shownIds: the bookmarks that the active review shows. The duplicates
  // review also shows the originals, so that the user can compare the copies.
  // countedIds: the bookmarks that the review counts. The originals are not
  // problems, so the count does not include them.
  const review = useMemo(() => {
    if (reviewMode === 'broken') {
      return { shownIds: brokenIds, countedIds: brokenIds };
    }
    if (reviewMode === 'duplicates') {
      return {
        shownIds: duplicates.allIds,
        countedIds: duplicates.extraCopies,
      };
    }
    return null;
  }, [reviewMode, brokenIds, duplicates]);

  const filteredTree = useMemo(() => {
    const tree = review
      ? filterTreeByIds(bookmarksOrFolders, review.shownIds)
      : bookmarksOrFolders;
    if (!query) {
      return tree;
    }
    return filterTree(tree, query);
  }, [bookmarksOrFolders, query, review]);

  const reviewCount = useMemo(
    () => (review ? countBookmarksByIds(filteredTree, review.countedIds) : 0),
    [review, filteredTree]
  );

  useEffect(() => {
    openPage();
  }, [openPage]);

  // Delete the extra copies that the tree shows now. When a search is
  // active, the copies that the search hides stay.
  function handleDeleteAll() {
    const ids = collectAllBookmarks(filteredTree)
      .filter((b) => duplicates.extraCopies.has(b.id))
      .map((b) => b.id);
    removeBookmarks(ids);
  }

  useBookmarkKeyboardShortcuts();
  useBookmarkSync();

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-destructive">
        <p>Error: {error}</p>
        <Button variant="outline" className="mt-4" onClick={() => openPage()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-4">
      <Card
        className="flex-1 gap-0 py-0 w-full"
        onDragOver={(e) => e.preventDefault()}
      >
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-primary" />
            <CardTitle className="font-display text-base">Bookmarks</CardTitle>
          </div>
          <div className="flex flex-1 items-center gap-1.5 rounded-md border bg-transparent px-2 py-1 max-w-2/4">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground min-w-0"
            />
            {search && (
              <button
                onClick={() => {
                  setSearch('');
                  searchInputRef.current?.focus();
                }}
                className="shrink-0 rounded-sm p-0.5 hover:bg-accent cursor-pointer"
              >
                <X className="h-3 w-3 text-muted-foreground" />
              </button>
            )}
          </div>
          <div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={toggleExpandAll}
                >
                  {allExpanded ? (
                    <ChevronsDownUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {allExpanded ? 'Collapse all' : 'Expand all'}
              </TooltipContent>
            </Tooltip>
          </div>
        </CardHeader>
        <Separator />
        {reviewMode && (
          <div className="flex items-center gap-2 bg-muted/50 px-4 py-1.5 text-xs text-muted-foreground">
            <ListFilter className="h-3.5 w-3.5 shrink-0" />
            <ReviewSummary mode={reviewMode} count={reviewCount} />
            {reviewMode === 'duplicates' && reviewCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="h-6 px-2 text-xs text-destructive hover:text-destructive"
                onClick={() => setDeleteAllOpen(true)}
              >
                Delete extra copies
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={stopReview}
            >
              Show all bookmarks
            </Button>
          </div>
        )}
        {/* Always ask before this delete, because it can remove many
            bookmarks at one time. */}
        <DeleteDialog
          extraCopyCount={reviewCount}
          open={isDeleteAllOpen}
          onOpenChange={setDeleteAllOpen}
          onConfirm={handleDeleteAll}
        />
        <CardContent className="p-2">
          {bookmarksOrFolders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-3 text-muted-foreground">
              <p>No bookmarks yet</p>
              <p className="text-sm">Add a bookmark or folder to get started</p>
            </div>
          ) : reviewMode && filteredTree.length === 0 && !query ? (
            <ReviewDone
              message={
                reviewMode === 'broken'
                  ? 'All links are reviewed'
                  : 'No duplicates left'
              }
              onDone={stopReview}
            />
          ) : filteredTree.length === 0 ? (
            <NoResults />
          ) : (
            <BookmarkTree bookmarksOrFolders={filteredTree} />
          )}
        </CardContent>
      </Card>
      <div className="w-72 shrink-0 space-y-4">
        <SettingsCard />
        <ScanCard />
        <DuplicatesCard />
        <FeedbackNote />
      </div>
    </div>
  );
}

interface ReviewSummaryProps {
  mode: ReviewMode;
  count: number;
}

function ReviewSummary({ mode, count }: ReviewSummaryProps) {
  const number = <span className="font-semibold text-foreground">{count}</span>;
  if (mode === 'broken') {
    return (
      <span className="flex-1">
        Showing {number}{' '}
        {count === 1 ? 'link that needs review' : 'links that need review'}
      </span>
    );
  }
  return (
    <span className="flex-1">
      {number} {count === 1 ? 'extra copy' : 'extra copies'} found
    </span>
  );
}

function NoResults() {
  return (
    <div className="flex flex-col items-center justify-center py-3 text-muted-foreground">
      <p className="text-sm">No results found</p>
    </div>
  );
}

interface ReviewDoneProps {
  message: string;
  onDone: () => void;
}

function ReviewDone({ message, onDone }: ReviewDoneProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-6 text-muted-foreground">
      <p className="text-sm">{message}</p>
      <Button variant="outline" size="sm" onClick={onDone}>
        Show all bookmarks
      </Button>
    </div>
  );
}

function filterTree(
  nodes: BookmarkOrFolder[],
  query: string
): BookmarkOrFolder[] {
  const result: BookmarkOrFolder[] = [];
  for (const node of nodes) {
    if (isBookmark(node)) {
      const titleMatch = node.title.toLowerCase().includes(query);
      const urlMatch = node.url.toLowerCase().includes(query);
      if (titleMatch || urlMatch) {
        result.push(node);
      }
    } else if (isFolder(node)) {
      const titleMatch = node.title.toLowerCase().includes(query);
      const filteredChildren = filterTree(node.children, query);
      if (titleMatch || filteredChildren.length > 0) {
        result.push({
          ...node,
          children: titleMatch ? node.children : filteredChildren,
        });
      }
    }
  }
  return result;
}
