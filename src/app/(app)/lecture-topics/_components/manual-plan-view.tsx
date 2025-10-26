
"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PlusCircle, Save, Trash2 } from "lucide-react"
import { Topic, TeachingPlan, WeeklyPlan } from "@/lib/topics-db"

interface ManualPlanViewProps {
  onSavePlan: (plan: TeachingPlan) => void
  existingPlan?: TeachingPlan | null
}

const createEmptyTopic = (): WeeklyPlan["topics"][0] => ({
  id: `topic-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
  title: "",
  objectives: "",
  classes: 1,
});

const createEmptyWeek = (): WeeklyPlan => ({
  week: 1,
  topics: [createEmptyTopic()],
});

export function ManualPlanView({
  onSavePlan,
  existingPlan,
}: ManualPlanViewProps) {
  const [weeklyPlans, setWeeklyPlans] = useState<WeeklyPlan[]>(
    existingPlan?.weekly_plans && Array.isArray(existingPlan.weekly_plans) && existingPlan.weekly_plans.length > 0
      ? existingPlan.weekly_plans as WeeklyPlan[]
      : [createEmptyWeek()]
  )

  const handleWeekChange = (
    weekIndex: number,
    field: keyof WeeklyPlan,
    value: any
  ) => {
    const newPlans = [...weeklyPlans]
    const plan = newPlans[weekIndex]
    if (plan && typeof field === "string") {
      ;(plan as any)[field] = value
    }
    setWeeklyPlans(newPlans)
  }

  const handleTopicChange = (
    weekIndex: number,
    topicIndex: number,
    field: keyof WeeklyPlan["topics"][0],
    value: string | number
  ) => {
    const newPlans = [...weeklyPlans]
    const plan = newPlans[weekIndex]
    if (plan) {
      const topic = plan.topics[topicIndex]
      if (topic) {
        ;(topic as any)[field] = value
        setWeeklyPlans(newPlans)
      }
    }
  }

  const addTopicToWeek = (weekIndex: number) => {
    const newPlans = [...weeklyPlans]
    const plan = newPlans[weekIndex]
    if (plan) {
      plan.topics.push(createEmptyTopic())
      setWeeklyPlans(newPlans)
    }
  }

  const removeTopicFromWeek = (weekIndex: number, topicIndex: number) => {
    const newPlans = [...weeklyPlans]
    const plan = newPlans[weekIndex]
    if (plan) {
      plan.topics.splice(topicIndex, 1)
      setWeeklyPlans(newPlans)
    }
  }

  const addWeek = () => {
    setWeeklyPlans([
      ...weeklyPlans,
      {
        week: weeklyPlans.length + 1,
        topics: [createEmptyTopic()],
      },
    ])
  }

  const removeWeek = (weekIndex: number) => {
    const newPlans = [...weeklyPlans]
    newPlans.splice(weekIndex, 1)
    // Re-number weeks
    newPlans.forEach((plan, index) => {
      plan.week = index + 1
    })
    setWeeklyPlans(newPlans)
  }

  const handleSave = () => {
    const plan: TeachingPlan = {
      type: "manual",
      weekly_plans: weeklyPlans.filter(week => week.topics.length > 0),
    }
    onSavePlan(plan)
  }

  return (
    <div className="space-y-6">
      {weeklyPlans.map((week, weekIndex) => (
        <Card key={weekIndex}>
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
                className="grid grid-cols-1 gap-4 rounded-md border p-4 md:grid-cols-1"
              >
                <div className="relative grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="absolute -top-3 -right-3"
                        onClick={() => removeTopicFromWeek(weekIndex, topicIndex)
                        }
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                    <div className="space-y-2 md:col-span-2">
                        <Label htmlFor={`week-${weekIndex}-topic-${topicIndex}`}>
                            Topic Title
                        </Label>
                        <Input
                            id={`week-${weekIndex}-topic-${topicIndex}`}
                            value={topic.title}
                            onChange={(e) =>
                            handleTopicChange(
                                weekIndex,
                                topicIndex,
                                "title",
                                e.target.value
                            )
                            }
                            placeholder="e.g., Introduction to Algebra"
                        />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor={`week-${weekIndex}-classes-${topicIndex}`}>
                            Classes
                        </Label>
                        <Input
                            id={`week-${weekIndex}-classes-${topicIndex}`}
                            type="number"
                            min="1"
                            value={topic.classes}
                            onChange={(e) => {
                                const value = e.target.value;
                                handleTopicChange(
                                    weekIndex,
                                    topicIndex,
                                    "classes",
                                    value === "" ? "" : parseInt(value, 10)
                                );
                            }}
                            onBlur={(e) => {
                                const value = e.target.value;
                                if (value === "" || parseInt(value, 10) < 1) {
                                    handleTopicChange(
                                        weekIndex,
                                        topicIndex,
                                        "classes",
                                        1
                                    );
                                }
                            }}
                        />
                    </div>
                </div>
                 <div className="space-y-2">
                    <Label
                        htmlFor={`week-${weekIndex}-objectives-${topicIndex}`}
                    >
                        Learning Objectives
                    </Label>
                    <Input
                        id={`week-${weekIndex}-objectives-${topicIndex}`}
                        value={topic.objectives}
                        onChange={(e) =>
                        handleTopicChange(
                            weekIndex,
                            topicIndex,
                            "objectives",
                            e.target.value
                        )
                        }
                        placeholder="e.g., Solve linear equations"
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

      <div className="flex justify-between">
        <Button variant="outline" onClick={addWeek}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Week
        </Button>
        <Button onClick={handleSave}>
          <Save className="mr-2 h-4 w-4" />
          Save Plan
        </Button>
      </div>
    </div>
  )
}
