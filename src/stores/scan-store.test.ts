import { useReviewStore } from '@/stores/review-store';
import { useScanStore } from '@/stores/scan-store';
import { beforeEach, describe, expect, it } from 'vitest';

beforeEach(() => {
  useScanStore.setState({
    scanStatus: 'done',
    brokenIds: new Set(['a', 'b']),
    scanProgress: 2,
    scanTotal: 2,
    permissionDenied: false,
  });
  useReviewStore.setState({ reviewMode: null });
});

describe('dismissBroken', () => {
  it('removes the bookmark from the broken links', () => {
    useScanStore.getState().dismissBroken('a');

    expect([...useScanStore.getState().brokenIds]).toEqual(['b']);
  });

  it('keeps the same set when the bookmark is not broken', () => {
    const before = useScanStore.getState().brokenIds;

    useScanStore.getState().dismissBroken('missing');

    expect(useScanStore.getState().brokenIds).toBe(before);
  });
});

describe('clearResults', () => {
  it('removes the results', () => {
    useScanStore.getState().clearResults();

    const state = useScanStore.getState();
    expect(state.scanStatus).toBe('idle');
    expect(state.brokenIds.size).toBe(0);
  });

  it('stops a review of broken links', () => {
    useReviewStore.getState().startReview('broken');

    useScanStore.getState().clearResults();

    expect(useReviewStore.getState().reviewMode).toBeNull();
  });

  it('does not stop a review of duplicates', () => {
    useReviewStore.getState().startReview('duplicates');

    useScanStore.getState().clearResults();

    expect(useReviewStore.getState().reviewMode).toBe('duplicates');
  });
});
