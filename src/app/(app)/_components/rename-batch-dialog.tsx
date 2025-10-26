'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface RenameBatchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRenameBatch: (newBatchName: string) => void;
  currentBatchName: string;
}

export function RenameBatchDialog({
  open,
  onOpenChange,
  onRenameBatch,
  currentBatchName,
}: RenameBatchDialogProps) {
  const [newBatchName, setNewBatchName] = useState(currentBatchName);

  useEffect(() => {
    if (open) {
      setNewBatchName(currentBatchName);
    }
  }, [open, currentBatchName]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newBatchName.trim() && newBatchName.trim() !== currentBatchName) {
      onRenameBatch(newBatchName.trim());
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Rename Batch</DialogTitle>
            <DialogDescription>
              Enter a new name for the batch "{currentBatchName}".
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="batch-name" className="text-right">
                New Name
              </Label>
              <Input
                id="batch-name"
                value={newBatchName}
                onChange={(e) => setNewBatchName(e.target.value)}
                className="col-span-3"
                placeholder="e.g., Chemistry 101"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit">Rename Batch</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
