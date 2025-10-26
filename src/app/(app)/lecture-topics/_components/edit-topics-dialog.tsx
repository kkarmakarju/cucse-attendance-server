

"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { PlusCircle, Save, Trash2, X } from "lucide-react"
import type { Topic } from "@/lib/topics-db"

interface EditTopicsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (topics: Topic[]) => void
  batchName: string | null
  topics: Topic[]
}

export function EditTopicsDialog({
  open,
  onOpenChange,
  onSave,
  batchName,
  topics: initialTopics,
}: EditTopicsDialogProps) {
  const [topics, setTopics] = useState<Topic[]>([])

  useEffect(() => {
    if (open) {
      // Deep copy to avoid mutating the original state
      setTopics(JSON.parse(JSON.stringify(initialTopics)))
    }
  }, [open, initialTopics])

  const handleUnitNameChange = (unitIndex: number, newName: string) => {
    const newTopics = [...topics]
    const unit = newTopics[unitIndex]
    if (unit) {
      unit.unit = newName
      setTopics(newTopics)
    }
  }

  const handleTopicNameChange = (
    unitIndex: number,
    topicIndex: number,
    newName: string
  ) => {
    const newTopics = [...topics]
    const unit = newTopics[unitIndex]
    if (unit) {
      unit.topics[topicIndex] = newName
      setTopics(newTopics)
    }
  }

  const addUnit = () => {
    setTopics([...topics, { unit: `Unit ${topics.length + 1}`, topics: ["New Topic"] }])
  }

  const removeUnit = (unitIndex: number) => {
    const newTopics = topics.filter((_, index) => index !== unitIndex)
    setTopics(newTopics)
  }

  const addTopic = (unitIndex: number) => {
    const newTopics = [...topics]
    const unit = newTopics[unitIndex]
    if (unit) {
      unit.topics.push("New Topic")
      setTopics(newTopics)
    }
  }

  const removeTopic = (unitIndex: number, topicIndex: number) => {
    const newTopics = [...topics]
    const unit = newTopics[unitIndex]
    if (unit) {
      unit.topics.splice(topicIndex, 1)
      setTopics(newTopics)
    }
  }

  const handleSave = () => {
    // Filter out empty units or topics before saving
    const cleanedTopics = topics
      .map(unit => ({
        unit: unit.unit.trim(),
        topics: unit.topics.map(topic => topic.trim()).filter(topic => topic !== ""),
      }))
      .filter(unit => unit.unit !== "" && unit.topics.length > 0);

    onSave(cleanedTopics)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Edit Topics for {batchName}</DialogTitle>
          <DialogDescription>
            Add, remove, or edit units and topics for this semester.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] p-4 border rounded-md">
          <div className="space-y-6">
            {topics.map((unit, unitIndex) => (
              <div key={unitIndex} className="p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center justify-between mb-4">
                  <Input
                    value={unit.unit}
                    onChange={(e) =>
                      handleUnitNameChange(unitIndex, e.target.value)
                    }
                    className="text-lg font-semibold flex-1 mr-2"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeUnit(unitIndex)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                <div className="space-y-2">
                  {unit.topics.map((topic, topicIndex) => (
                    <div
                      key={topicIndex}
                      className="flex items-center gap-2"
                    >
                      <Input
                        value={topic}
                        onChange={(e) =>
                          handleTopicNameChange(
                            unitIndex,
                            topicIndex,
                            e.target.value
                          )
                        }
                        placeholder="Topic name"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeTopic(unitIndex, topicIndex)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addTopic(unitIndex)}
                  >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Topic
                  </Button>
                </div>
              </div>
            ))}
            <Button variant="outline" onClick={addUnit} className="w-full">
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Unit
            </Button>
          </div>
        </ScrollArea>
        <DialogFooter>
          <Button onClick={handleSave}>
            <Save className="mr-2 h-4 w-4" />
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
