"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Loader } from "lucide-react"

interface GeneratePlanDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onGenerate: (classesPerWeek: number, totalWeeks: number) => void
  loading: boolean
}

export function GeneratePlanDialog({
  open,
  onOpenChange,
  onGenerate,
  loading,
}: GeneratePlanDialogProps) {
  const [classesPerWeek, setClassesPerWeek] = useState("3")
  const [totalWeeks, setTotalWeeks] = useState("12")

  const handleGenerateClick = () => {
    const weeks = parseInt(totalWeeks)
    if (weeks > 0) {
      onGenerate(parseInt(classesPerWeek), weeks)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generate AI Teaching Plan</DialogTitle>
          <DialogDescription>
            Select the constraints for the AI to generate the teaching plan.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="classes-per-week">Classes per Week</Label>
            <Select
              value={classesPerWeek}
              onValueChange={setClassesPerWeek}
              disabled={loading}
            >
              <SelectTrigger id="classes-per-week">
                <SelectValue placeholder="Select number of classes" />
              </SelectTrigger>
              <SelectContent>
                {[...Array(5)].map((_, i) => (
                  <SelectItem key={i + 1} value={String(i + 1)}>
                    {i + 1} class{i + 1 > 1 ? "es" : ""} per week
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="total-weeks">Total Weeks</Label>
            <Input
              id="total-weeks"
              type="number"
              value={totalWeeks}
              onChange={(e) => setTotalWeeks(e.target.value)}
              placeholder="e.g., 12"
              disabled={loading}
              min="1"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            onClick={handleGenerateClick}
            disabled={loading || !totalWeeks || parseInt(totalWeeks) < 1}
            className="w-full sm:w-auto"
          >
            {loading ? (
              <>
                <Loader className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              "Generate Plan"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
