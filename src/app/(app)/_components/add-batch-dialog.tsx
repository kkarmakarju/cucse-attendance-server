'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FolderPlus } from 'lucide-react';

interface AddBatchDialogProps {
  onAddBatch: (batchName: string) => void;
}

export function AddBatchDialog({ onAddBatch }: AddBatchDialogProps) {
  const [open, setOpen] = useState(false);
  const [batchName, setBatchName] = useState('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (batchName.trim()) {
      onAddBatch(batchName.trim());
      setBatchName('');
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full">
          <FolderPlus className="mr-2 h-4 w-4" />
          Add New Batch
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add New Batch</DialogTitle>
            <DialogDescription>
              Enter the name for the new batch or department.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="batch-name" className="text-right">
                Name
              </Label>
              <Input
                id="batch-name"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                className="col-span-3"
                placeholder="e.g., Chemistry 101"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit">Save Batch</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
