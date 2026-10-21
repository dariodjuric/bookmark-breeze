import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { isFolder, type Bookmark, type Folder } from '@/types/bookmark';

type DeleteTarget =
  | { bookmark: Bookmark; folder?: never; extraCopyCount?: never }
  | { bookmark?: never; folder: Folder; extraCopyCount?: never }
  // The number of extra copies of duplicate links. The originals stay.
  | { bookmark?: never; folder?: never; extraCopyCount: number };

type DeleteDialogProps = DeleteTarget & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export default function DeleteDialog({
  folder,
  extraCopyCount,
  open,
  onOpenChange,
  onConfirm,
}: DeleteDialogProps) {
  const isFolderItem = !!folder;

  const getTitle = () => {
    if (extraCopyCount !== undefined) {
      return `Delete ${extraCopyCount} ${extraCopyCount === 1 ? 'extra copy' : 'extra copies'}?`;
    }
    return `Delete ${isFolderItem ? 'folder' : 'bookmark'}?`;
  };

  const getDescription = () => {
    if (extraCopyCount !== undefined) {
      return 'The original of each link stays. The extra copies will be permanently deleted.';
    }
    if (!isFolderItem) {
      return 'This bookmark will be permanently deleted.';
    }
    const count = countDescendants(folder!);
    if (count > 0) {
      return `This folder contains ${count} bookmark${count === 1 ? '' : 's'}. All items will be permanently deleted.`;
    }
    return 'This empty folder will be permanently deleted.';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{getTitle()}</DialogTitle>
          <DialogDescription>{getDescription()}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function countDescendants(folder: Folder): number {
  return folder.children.reduce((count, child) => {
    if (isFolder(child)) {
      return count + 1 + countDescendants(child);
    }
    return count + 1;
  }, 0);
}
