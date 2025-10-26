
"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import type { Topic } from "@/lib/topics-db"
import { Button } from "@/components/ui/button"
import { Edit } from "lucide-react"

interface TopicsListDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  batchName: string | null
  isTeacher: boolean
  onEdit: () => void
  topics: Topic[]
}

export function TopicsListDialog({
  open,
  onOpenChange,
  batchName,
  isTeacher,
  onEdit,
  topics,
}: TopicsListDialogProps) {

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Semester Topics for {batchName}</DialogTitle>
          <DialogDescription>
            This is the complete list of topics to be covered in this
            semester.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] p-4">
          <div className="space-y-4">
            {topics.map((unit, index) => (
              <div key={index}>
                <h3 className="mb-2 text-lg font-semibold">{unit.unit}</h3>
                <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                  {unit.topics.map((topic, i) => (
                    <li key={i}>{topic}</li>
                  ))}
                </ul>
                {index < topics.length - 1 && <Separator className="mt-4" />}
              </div>
            ))}
             {topics.length === 0 && (
                <p className="text-center text-muted-foreground py-10">No topics have been added for this batch yet.</p>
             )}
          </div>
        </ScrollArea>
        {isTeacher && (
          <DialogFooter>
            <Button variant="outline" onClick={onEdit}>
              <Edit className="mr-2 h-4 w-4" />
              Edit Topics
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
