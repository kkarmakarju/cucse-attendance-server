
"use client"

import { useState, useEffect } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { TeachingPlan, WeeklyPlan } from "@/lib/topics-db"
import { Edit, PlusCircle, Save, Trash2, ChevronDown } from "lucide-react"
import { Label } from "@/components/ui/label"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useUser } from "@/context/user-context"

interface StudyPlanDisplayProps {
  plan: TeachingPlan
  onSave: (plan: TeachingPlan) => void
  onDelete: () => void
}

const createEmptyTopic = (): WeeklyPlan["topics"][0] => ({
  id: `topic-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
  title: "",
  objectives: "",
  classes: 1,
})

export function StudyPlanDisplay({ plan, onSave, onDelete }: StudyPlanDisplayProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editedPlan, setEditedPlan] = useState<TeachingPlan>(plan)
  const [selectedWeeks, setSelectedWeeks] = useState<number[]>([])
  const { user } = useUser()

  useEffect(() => {
    if (plan.weekly_plans && Array.isArray(plan.weekly_plans) && plan.weekly_plans.length > 0) {
      setSelectedWeeks(plan.weekly_plans.map(w => w.week))
    }
  }, [plan])

  useEffect(() => {
    if (!isEditing) {
      setEditedPlan(plan)
    }
  }, [plan, isEditing])

  const handleEdit = () => {
    setEditedPlan(JSON.parse(JSON.stringify(plan))) // Deep copy
    setIsEditing(true)
  }

  const handleSave = () => {
    const planToSave: TeachingPlan = {
      ...editedPlan,
      weekly_plans: (editedPlan.weekly_plans as WeeklyPlan[]).filter(week => week.topics.length > 0),
    }
    onSave(planToSave)
    setIsEditing(false)
  }

  const handleTopicChange = (
    weekIndex: number,
    topicIndex: number,
    field: keyof WeeklyPlan["topics"][0],
    value: string | number
  ) => {
    const newPlan = { ...editedPlan }
    const week = (newPlan.weekly_plans as WeeklyPlan[])?.[weekIndex]
    if (week) {
      const topic = week.topics[topicIndex]
      if (topic) {
        if (field === "classes") {
          const numValue =
            typeof value === "string" ? parseInt(value, 10) : value
          ;(topic as any)[field] = isNaN(numValue) ? "" : numValue
        } else {
          ;(topic as any)[field] = value
        }
        setEditedPlan(newPlan)
      }
    }
  }

  const handleTopicBlur = (
    weekIndex: number,
    topicIndex: number,
    field: keyof WeeklyPlan["topics"][0]
  ) => {
    const newPlan = { ...editedPlan }
    const week = (newPlan.weekly_plans as WeeklyPlan[])?.[weekIndex]
    if (week && field === "classes") {
      const topic = week.topics[topicIndex]
      if (topic && (topic.classes === "" || Number(topic.classes) < 1)) {
        topic.classes = 1
        setEditedPlan(newPlan)
      }
    }
  }

  const addTopicToWeek = (weekIndex: number) => {
    const newPlan = { ...editedPlan }
    const week = (newPlan.weekly_plans as WeeklyPlan[])?.[weekIndex]
    if (week) {
      week.topics.push(createEmptyTopic())
      setEditedPlan(newPlan)
    }
  }

  const removeTopicFromWeek = (weekIndex: number, topicIndex: number) => {
    const newPlan = { ...editedPlan }
    const week = (newPlan.weekly_plans as WeeklyPlan[])?.[weekIndex]
    if (week) {
      week.topics.splice(topicIndex, 1)
      setEditedPlan(newPlan)
    }
  }

  const addWeek = () => {
    const newPlan = { ...editedPlan }
    if (newPlan.weekly_plans && Array.isArray(newPlan.weekly_plans)) {
      newPlan.weekly_plans.push({
        week: (newPlan.weekly_plans[newPlan.weekly_plans.length - 1]?.week || 0) + 1,
        topics: [createEmptyTopic()],
      })
      setEditedPlan(newPlan)
    }
  }

  const removeWeek = (weekIndex: number) => {
    const newPlan = { ...editedPlan }
    if (newPlan.weekly_plans && Array.isArray(newPlan.weekly_plans)) {
      newPlan.weekly_plans.splice(weekIndex, 1)
      newPlan.weekly_plans.forEach((plan, index) => {
        plan.week = index + 1
      })
      setEditedPlan(newPlan)
    }
  }
  
  const toggleWeekSelection = (week: number) => {
    setSelectedWeeks(prev =>
      prev.includes(week) ? prev.filter(w => w !== week) : [...prev, week]
    )
  }

  const toggleAllWeeks = () => {
    if (plan.weekly_plans && Array.isArray(plan.weekly_plans) && plan.weekly_plans.length && selectedWeeks.length === plan.weekly_plans.length) {
      setSelectedWeeks([])
    } else if (plan.weekly_plans && Array.isArray(plan.weekly_plans)) {
      setSelectedWeeks(plan.weekly_plans.map(w => w.week) || [])
    }
  }


  const displayedPlans = Array.isArray(plan.weekly_plans) ? plan.weekly_plans.filter(w => selectedWeeks.includes(w.week)) : []
  const isTeacher = user?.role === 'teacher';

  if (isEditing && isTeacher) {
    return (
      <div className="space-y-4">
        <CardHeader>
          <CardTitle>Editing Teaching Plan</CardTitle>
          <CardDescription>
            Adjust the titles, objectives, and classes for each topic.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.isArray(editedPlan.weekly_plans) && editedPlan.weekly_plans.map((week, weekIndex) => (
            <Card key={weekIndex} className="bg-muted/50">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Week {week.week}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeWeek(weekIndex)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {week.topics.map((topic, topicIndex) => (
                  <div
                    key={topic.id}
                    className="relative grid grid-cols-1 gap-4 rounded-md border bg-background p-4"
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-2"
                      onClick={() =>
                        removeTopicFromWeek(weekIndex, topicIndex)
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div className="space-y-2 md:col-span-2">
                        <Label>Topic Title</Label>
                        <Input
                          value={topic.title}
                          onChange={e =>
                            handleTopicChange(
                              weekIndex,
                              topicIndex,
                              "title",
                              e.target.value
                            )
                          }
                          placeholder="Topic Title"
                          className="font-semibold"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Classes</Label>
                        <Input
                          type="number"
                          value={topic.classes}
                          onChange={e => {
                            handleTopicChange(
                              weekIndex,
                              topicIndex,
                              "classes",
                              e.target.value
                            )
                          }}
                          onBlur={() =>
                            handleTopicBlur(weekIndex, topicIndex, "classes")
                          }
                          placeholder="1"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Learning Objectives</Label>
                      <Textarea
                        value={topic.objectives}
                        onChange={e =>
                          handleTopicChange(
                            weekIndex,
                            topicIndex,
                            "objectives",
                            e.target.value
                          )
                        }
                        placeholder="Learning Objectives"
                      />
                    </div>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addTopicToWeek(weekIndex)}
                >
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Topic
                </Button>
              </CardContent>
            </Card>
          ))}
        </CardContent>
        <CardFooter className="flex justify-between border-t bg-muted/50 p-4">
          <Button variant="outline" onClick={addWeek}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Week
          </Button>
          <Button onClick={handleSave}>
            <Save className="mr-2 h-4 w-4" />
            Save Changes
          </Button>
        </CardFooter>
      </div>
    )
  }
  
  const getSelectedWeeksText = () => {
    if (!plan.weekly_plans || !Array.isArray(plan.weekly_plans)) return "Select Weeks";
    if (selectedWeeks.length === plan.weekly_plans.length) return "All Weeks";
    if (selectedWeeks.length === 0) return "Select Weeks";
    if (selectedWeeks.length === 1) return `Week ${selectedWeeks[0]}`;
    return `${selectedWeeks.length} weeks selected`;
  };

  return (
    <>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>
              {plan.type === "ai" ? "AI-Generated" : "Manually Created"} Teaching
              Plan
            </CardTitle>
            <CardDescription>
              A week-by-week breakdown of topics for this semester.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {plan.weekly_plans && Array.isArray(plan.weekly_plans) && plan.weekly_plans.length > 0 && (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full sm:w-[180px]">
                    {getSelectedWeeksText()}
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                  <DropdownMenuLabel>Show Weeks</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                   <ScrollArea className="h-[200px]">
                    <DropdownMenuCheckboxItem
                      checked={plan.weekly_plans?.length ? selectedWeeks.length === plan.weekly_plans.length : false}
                      onSelect={e => e.preventDefault()}
                      onClick={toggleAllWeeks}
                    >
                      All Weeks
                    </DropdownMenuCheckboxItem>
                    {plan.weekly_plans.map(week => (
                      <DropdownMenuCheckboxItem
                        key={week.week}
                        checked={selectedWeeks.includes(week.week)}
                        onSelect={e => e.preventDefault()}
                        onClick={() => toggleWeekSelection(week.week)}
                      >
                        Week {week.week}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </ScrollArea>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {isTeacher &&
              <Button variant="outline" size="icon" onClick={handleEdit}>
                <Edit className="h-4 w-4" />
              </Button>
            }
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {displayedPlans && displayedPlans.length > 0 ? (
            displayedPlans.sort((a,b) => a.week - b.week).map(displayedPlan => (
              <div
                key={displayedPlan.week}
                className="border-l-2 border-primary pl-4"
              >
                <h3 className="text-lg font-semibold">
                  Week {displayedPlan.week}
                </h3>
                <div className="mt-2 space-y-4">
                  {displayedPlan.topics.map(topic => (
                    <div key={topic.id} className="rounded-md bg-muted/50 p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-semibold">{topic.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {topic.objectives}
                          </p>
                        </div>
                        <div className="ml-4 text-right">
                          <p className="text-xs font-semibold text-muted-foreground">
                            CLASSES
                          </p>
                          <p className="text-lg font-bold">{topic.classes}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              <p>No topics found for the selected week(s).</p>
            </div>
          )}
        </div>
      </CardContent>
    </>
  )
}
