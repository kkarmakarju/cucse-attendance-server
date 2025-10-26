

"use client"

import { useState, useEffect, useCallback } from "react"
import { useBatch } from "@/context/batch-context"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BookOpen, Bot, Edit, GraduationCap, Loader, RefreshCw, Trash2, Users } from "lucide-react"
import { TopicsListDialog } from "./_components/topics-list-dialog"
import type { TeachingPlan, Topic } from "@/lib/topics-db"
import { GeneratePlanDialog } from "./_components/generate-plan-dialog"
import { generateTeachingPlan } from "@/ai/flows/generate-teaching-plan"
import { useToast } from "@/hooks/use-toast"
import { StudyPlanDisplay } from "./_components/study-plan-display"
import { ManualPlanView } from "./_components/manual-plan-view"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfirmationDialog } from "../_components/confirmation-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { EditTopicsDialog } from "./_components/edit-topics-dialog"
import type { Batch } from "@/lib/definitions"
import { supabase } from "@/lib/supabase/client"
import { useUser } from "@/context/user-context"
import { getTopicsForBatch, saveTopicsForBatch, getTeachingPlanForBatch, saveTeachingPlanForBatch, deleteTeachingPlanForBatch } from "@/lib/topics-db";


type JoinedBatchInfo = {
  id: number,
  name: string;
};

export default function LectureTopicsPage() {
  const { selectedBatch } = useBatch()
  const { user } = useUser()
  const [topics, setTopics] = useState<Topic[]>([])
  const [teachingPlan, setTeachingPlan] = useState<TeachingPlan | null>(null)
  const [isEditTopicsDialogOpen, setIsEditTopicsDialogOpen] = useState(false);
  const [isGeneratePlanOpen, setIsGeneratePlanOpen] = useState(false)
  const [isCreatingManualPlan, setIsCreatingManualPlan] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingPlan, setIsLoadingPlan] = useState(false)
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
  const { toast } = useToast()
  
  const [joinedBatches, setJoinedBatches] = useState<JoinedBatchInfo[]>([]);
  const [studentSelectedBatch, setStudentSelectedBatch] = useState<Batch | null>(null);

  // Effect for students to fetch their joined batches
  useEffect(() => {
    const fetchStudentJoinedBatches = async () => {
      if (!user || user.role !== 'student') return;
      setIsLoading(true);
      const { data, error } = await supabase
        .from('student_batches')
        .select('batches(*)')
        .eq('student_id', user.id);

      if (error) {
        console.error("Error fetching joined batches", error);
        setJoinedBatches([]);
      } else {
        const batches = data.map(item => item.batches).filter((b): b is Batch => !!b);
        setJoinedBatches(batches);
        if (batches.length > 0 && !studentSelectedBatch) {
          setStudentSelectedBatch(batches[0]);
        }
      }
      setIsLoading(false);
    };

    if (user?.role === 'student') {
        fetchStudentJoinedBatches();
    }
  }, [user]);
  
  const batchToLoad = user?.role === 'teacher' ? selectedBatch : studentSelectedBatch;

  // Effect to load topics and plans for the selected batch
  useEffect(() => {
    async function loadData() {
      if (!batchToLoad) {
        setTopics([])
        setTeachingPlan(null)
        setIsLoading(false)
        return
      };
      
      setIsLoading(true);

      const savedTopics = await getTopicsForBatch(batchToLoad.id);
      setTopics(savedTopics);
      
      const savedPlan = await getTeachingPlanForBatch(batchToLoad.id);
      setTeachingPlan(savedPlan);
      
      setIsCreatingManualPlan(false)
      setIsLoading(false);
    }
    loadData();
  }, [batchToLoad])

  const handleGeneratePlan = async (classesPerWeek: number, totalWeeks: number) => {
    if (!batchToLoad) return
    setIsLoadingPlan(true)
    setIsCreatingManualPlan(false)

    const topicList = topics.flatMap((t) => t.topics)

    try {
      const result = await generateTeachingPlan({
        topics: topicList,
        classesPerWeek: classesPerWeek,
        totalWeeks: totalWeeks,
      })
      const newPlan: TeachingPlan = {
        type: "ai",
        weekly_plans: result.weeklyPlans,
      }
      await handleSavePlan(newPlan);
      
      toast({
        title: "Teaching Plan Generated",
        description: "The AI has created a teaching plan for your batch.",
      })
    } catch (error) {
      console.error("Failed to generate teaching plan", error)
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: "Could not generate the teaching plan. Please try again.",
      })
    } finally {
      setIsLoadingPlan(false)
      setIsGeneratePlanOpen(false)
    }
  }
  
  const handleSavePlan = async (plan: TeachingPlan) => {
    if (!batchToLoad) return;
    
    const isPlanSubstantive = plan.weekly_plans && Array.isArray(plan.weekly_plans) && plan.weekly_plans.some(week => week.topics.length > 0 && week.topics.some(topic => topic.title));

    if (isPlanSubstantive) {
        try {
            const savedPlan = await saveTeachingPlanForBatch(batchToLoad.id, plan);
            setTeachingPlan(savedPlan);
            toast({ title: "Teaching Plan Saved", description: "Your teaching plan has been saved." });
        } catch(e: any) {
            toast({ variant: "destructive", title: "Save Failed", description: e.message });
        }
    } else {
        await handleDeletePlan();
        toast({ title: "Teaching Plan Cleared", description: "Your teaching plan was cleared because it was empty." });
    }
    
    setIsCreatingManualPlan(false);
  }

  const confirmDeletePlan = () => {
    setIsDeleteConfirmOpen(true);
  }

  const handleDeletePlan = async () => {
    if (!batchToLoad) return;
    try {
        await deleteTeachingPlanForBatch(batchToLoad.id);
        setTeachingPlan(null);
        toast({
          title: "Teaching Plan Deleted",
          description: "The teaching plan for this batch has been removed.",
        });
    } catch(e: any) {
        toast({ variant: 'destructive', title: 'Deletion Failed', description: e.message });
    }
    setIsDeleteConfirmOpen(false);
  }

  const handleSaveTopics = async (newTopics: Topic[]) => {
    if (!selectedBatch) return;
    try {
      await saveTopicsForBatch(selectedBatch.id, newTopics);
      setTopics(newTopics);
      toast({
        title: "Topics Saved",
        description: `The topic list for ${selectedBatch.name} has been updated.`
      });
    } catch(e: any) {
      toast({
        variant: "destructive",
        title: "Error saving topics",
        description: e.message,
      });
    }
  };
  
  const isTeacher = user?.role === 'teacher';
  const currentBatch = isTeacher ? selectedBatch : studentSelectedBatch;

  if (isTeacher && !selectedBatch) {
    return (
      <div className="flex h-full items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground" />
            <CardTitle>Select a Batch</CardTitle>
            <CardDescription>
              Please select a batch from the side panel to manage lecture topics and teaching plans.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }
  
  if (!isTeacher && joinedBatches.length === 0 && !isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <Users className="mx-auto h-12 w-12 text-muted-foreground" />
            <CardTitle>No Classes Joined</CardTitle>
            <CardDescription>
              You have not joined any classes yet. Please join a class from the dashboard to see lecture topics.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto">
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Lecture Topics {currentBatch ? `for ${currentBatch.name}`: ''}</CardTitle>
             <CardDescription>
              {isTeacher
                ? "View the curriculum and create a teaching plan for the semester."
                : "View the curriculum for this batch."}
            </CardDescription>
          </CardHeader>
            <CardContent>
              {isTeacher ? (
                 <div className="flex gap-2">
                     <Button variant="outline" onClick={() => setIsEditTopicsDialogOpen(true)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Topics
                    </Button>
                </div>
              ) : (
                <div className="grid gap-2 max-w-sm">
                  <Label>Select a Batch</Label>
                  <Select 
                    value={studentSelectedBatch?.id.toString()}
                    onValueChange={(value) => {
                      const batch = joinedBatches.find(b => b.id.toString() === value);
                      setStudentSelectedBatch(batch || null);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a batch to view topics" />
                    </SelectTrigger>
                    <SelectContent>
                      {joinedBatches.map(batch => (
                        <SelectItem key={batch.id} value={batch.id.toString()}>
                          {batch.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
        </Card>

        {isLoading || isLoadingPlan ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-4 p-12 text-muted-foreground">
              <Loader className="h-12 w-12 animate-spin" />
              <p>Loading Teaching Plan...</p>
            </CardContent>
          </Card>
        ) : teachingPlan && !isCreatingManualPlan ? (
          <Card>
            <StudyPlanDisplay plan={teachingPlan} onSave={handleSavePlan} onDelete={confirmDeletePlan} />
            {isTeacher && (
                <CardFooter className="flex justify-between border-t bg-muted/50 p-4">
                <Button variant="destructive" onClick={confirmDeletePlan}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Plan
                </Button>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsCreatingManualPlan(true)}>
                    <Edit className="mr-2 h-4 w-4" />
                    Create Manual Plan
                    </Button>
                    <Button onClick={() => setIsGeneratePlanOpen(true)}>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Regenerate Plan
                    </Button>
                </div>
                </CardFooter>
            )}
          </Card>
        ) : isCreatingManualPlan && isTeacher ? (
            <ManualPlanView onSavePlan={handleSavePlan} existingPlan={teachingPlan} />
        ) : isTeacher ? (
          <Card>
            <CardHeader>
              <CardTitle>Create a Teaching Plan</CardTitle>
              <CardDescription>
                Choose how you want to structure the semester.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="ai" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="ai">
                    <Bot className="mr-2 h-4 w-4" />
                    Generate with AI
                  </TabsTrigger>
                  <TabsTrigger value="manual">
                    <Edit className="mr-2 h-4 w-4" />
                    Create Manually
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="ai" className="pt-6">
                    <div className="text-center text-muted-foreground space-y-4">
                        <p>Let our AI assistant create a balanced, week-by-week teaching plan for you.</p>
                        <Button onClick={() => setIsGeneratePlanOpen(true)} disabled={topics.length === 0}>
                            <Bot className="mr-2 h-4 w-4" />
                            Generate AI Plan
                        </Button>
                         {topics.length === 0 && <p className="text-xs text-destructive">You must add topics to the batch before generating a plan.</p>}
                    </div>
                </TabsContent>
                <TabsContent value="manual" className="pt-6">
                   <ManualPlanView onSavePlan={handleSavePlan} existingPlan={teachingPlan} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        ) : (
           currentBatch && 
            <Card>
                <CardHeader>
                    <CardTitle>No Teaching Plan Available</CardTitle>
                    <CardDescription>
                        There is no teaching plan available for this batch yet.
                    </CardDescription>
                </CardHeader>
            </Card>
        )}
      </div>

       <EditTopicsDialog
        open={isEditTopicsDialogOpen}
        onOpenChange={setIsEditTopicsDialogOpen}
        batchName={currentBatch?.name || null}
        topics={topics}
        onSave={handleSaveTopics}
      />
      <GeneratePlanDialog
        open={isGeneratePlanOpen}
        onOpenChange={setIsGeneratePlanOpen}
        onGenerate={handleGeneratePlan}
        loading={isLoadingPlan}
      />
      <ConfirmationDialog
        open={isDeleteConfirmOpen}
        onOpenChange={setIsDeleteConfirmOpen}
        onConfirm={handleDeletePlan}
        title="Are you sure?"
        description="This will permanently delete the teaching plan for this batch. This action cannot be undone."
      />
    </div>
  )
}
