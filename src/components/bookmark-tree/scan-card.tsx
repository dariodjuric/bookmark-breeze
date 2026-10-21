import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { countBookmarksByIds } from '@/lib/tree-filter';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useReviewStore } from '@/stores/review-store';
import { useScanStore } from '@/stores/scan-store';
import { Link2Off, ListFilter, RotateCw, X } from 'lucide-react';
import { useMemo } from 'react';

export default function ScanCard() {
  const scanStatus = useScanStore((s) => s.scanStatus);
  const brokenIds = useScanStore((s) => s.brokenIds);
  const scanProgress = useScanStore((s) => s.scanProgress);
  const scanTotal = useScanStore((s) => s.scanTotal);
  const permissionDenied = useScanStore((s) => s.permissionDenied);
  const startScan = useScanStore((s) => s.startScan);
  const cancelScan = useScanStore((s) => s.cancelScan);
  const clearResults = useScanStore((s) => s.clearResults);
  const isReviewing = useReviewStore((s) => s.reviewMode === 'broken');
  const startReview = useReviewStore((s) => s.startReview);
  const stopReview = useReviewStore((s) => s.stopReview);

  const bookmarksOrFolders = useBookmarkStore((s) => s.bookmarksOrFolders);

  const brokenCount = useMemo(
    () => countBookmarksByIds(bookmarksOrFolders, brokenIds),
    [bookmarksOrFolders, brokenIds]
  );

  const progressPercent = scanTotal > 0 ? (scanProgress / scanTotal) * 100 : 0;

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-row items-center gap-2 px-4 py-3">
        <Link2Off className="h-4 w-4 text-primary" />
        <CardTitle className="font-display text-base">Broken links</CardTitle>
      </CardHeader>
      <Separator />
      <CardContent className="py-4">
        {scanStatus === 'idle' && <IdleContent />}
        {scanStatus === 'scanning' && (
          <ScanningContent
            progress={scanProgress}
            total={scanTotal}
            brokenCount={brokenCount}
            progressPercent={progressPercent}
            onCancel={cancelScan}
          />
        )}
        {scanStatus === 'done' && (
          <DoneContent
            brokenCount={brokenCount}
            isReviewing={isReviewing}
            onReview={() => startReview('broken')}
            onStopReview={stopReview}
            onScanAgain={handleScanAgain}
          />
        )}
        {permissionDenied && (
          <p className="text-xs text-destructive mt-2">
            Permission is required to check links. Please allow access when
            prompted.
          </p>
        )}
      </CardContent>
    </Card>
  );

  function handleScanAgain() {
    clearResults();
    startScan(bookmarksOrFolders);
  }

  function IdleContent() {
    return (
      <>
        <p className="text-sm text-muted-foreground mb-4">
          Scan your bookmarks to find broken or unreachable links.
        </p>
        <Button
          className="w-full"
          onClick={() => startScan(bookmarksOrFolders)}
        >
          <Link2Off className="h-4 w-4" />
          Scan for broken links
        </Button>
      </>
    );
  }
}

interface ScanningContentProps {
  progress: number;
  total: number;
  brokenCount: number;
  progressPercent: number;
  onCancel: () => void;
}

function ScanningContent({
  progress,
  total,
  brokenCount,
  progressPercent,
  onCancel,
}: ScanningContentProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">
          Scanning… {progress}/{total}
        </p>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={onCancel}
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
      <Progress value={progressPercent} />
      <p className="text-xs text-muted-foreground">
        {brokenCount} potentially broken {brokenCount === 1 ? 'link' : 'links'} found
      </p>
    </div>
  );
}

interface DoneContentProps {
  brokenCount: number;
  isReviewing: boolean;
  onReview: () => void;
  onStopReview: () => void;
  onScanAgain: () => void;
}

function DoneContent({
  brokenCount,
  isReviewing,
  onReview,
  onStopReview,
  onScanAgain,
}: DoneContentProps) {
  if (brokenCount === 0) {
    return (
      <>
        <p className="text-sm font-medium mb-1">Scan complete</p>
        <p className="text-sm text-muted-foreground mb-4">
          All links are healthy!
        </p>
        <Button className="w-full" variant="outline" onClick={onScanAgain}>
          <Link2Off className="h-4 w-4" />
          Scan again
        </Button>
      </>
    );
  }

  return (
    <>
      <p className="font-display text-3xl font-semibold leading-none text-center">
        {brokenCount}
      </p>
      <p className="text-sm text-muted-foreground text-center mt-1 mb-4">
        {brokenCount === 1 ? 'link needs' : 'links need'} review
      </p>
      {isReviewing ? (
        <Button className="w-full" variant="outline" onClick={onStopReview}>
          Show all bookmarks
        </Button>
      ) : (
        <Button className="w-full" onClick={onReview}>
          <ListFilter className="h-4 w-4" />
          Review links
        </Button>
      )}
      <Button
        className="w-full mt-2 text-muted-foreground"
        variant="ghost"
        size="sm"
        onClick={onScanAgain}
      >
        <RotateCw className="h-3.5 w-3.5" />
        Scan again
      </Button>
    </>
  );
}
