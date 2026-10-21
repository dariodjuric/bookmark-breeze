import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useDuplicates } from '@/hooks/use-duplicates';
import { useReviewStore } from '@/stores/review-store';
import { Copy, ListFilter } from 'lucide-react';

export default function DuplicatesCard() {
  const count = useDuplicates().extraCopies.size;
  const isReviewing = useReviewStore((s) => s.reviewMode === 'duplicates');
  const startReview = useReviewStore((s) => s.startReview);
  const stopReview = useReviewStore((s) => s.stopReview);

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-row items-center gap-2 px-4 py-3">
        <Copy className="h-4 w-4 text-primary" />
        <CardTitle className="font-display text-base">Duplicates</CardTitle>
      </CardHeader>
      <Separator />
      <CardContent className="py-4">
        {count === 0 ? (
          <p className="text-sm text-muted-foreground">
            No duplicate links found.
          </p>
        ) : (
          <>
            <p className="font-display text-3xl font-semibold leading-none text-center">
              {count}
            </p>
            <p className="text-sm text-muted-foreground text-center mt-1 mb-4">
              {count === 1 ? 'extra copy' : 'extra copies'}
            </p>
            {isReviewing ? (
              <Button className="w-full" variant="outline" onClick={stopReview}>
                Show all bookmarks
              </Button>
            ) : (
              <Button
                className="w-full"
                onClick={() => startReview('duplicates')}
              >
                <ListFilter className="h-4 w-4" />
                Review duplicates
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
