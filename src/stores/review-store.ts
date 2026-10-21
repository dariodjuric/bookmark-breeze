import { create } from 'zustand';

// 'broken' shows only the broken links in the tree. 'duplicates' shows the
// groups of bookmarks that have the same URL.
export type ReviewMode = 'broken' | 'duplicates';

interface ReviewState {
  reviewMode: ReviewMode | null;
}

interface ReviewActions {
  startReview: (mode: ReviewMode) => void;
  stopReview: () => void;
}

type ReviewStore = ReviewState & ReviewActions;

export const useReviewStore = create<ReviewStore>((set) => ({
  reviewMode: null,

  startReview: (mode) => {
    set({ reviewMode: mode });
  },

  stopReview: () => {
    set({ reviewMode: null });
  },
}));
