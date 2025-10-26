
'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Upload, CheckCircle2, XCircle, Loader, Camera, Send, Bot, Edit, BookOpen, Video } from 'lucide-react';
import type { Student, Batch, Profile, Json } from '@/lib/definitions';
import { takeAttendanceAction } from '@/app/actions';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import { useBatch } from '@/context/batch-context';
import { ConfirmationDialog } from '../../_components/confirmation-dialog';
import { TeachingPlan, WeeklyPlan, Topic, getTeachingPlanForBatch } from '@/lib/topics-db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { useUser } from '@/context/user-context';
import { supabase } from '@/lib/supabase/client';

type AttendanceRecord = {
  student: Student;
  status: 'present' | 'absent';
}

export function TeacherActionCenter() {
  const { selectedBatch } = useBatch();
  const { user } = useUser();
  const { toast } = useToast();

  const [attendanceResult, setAttendanceResult] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploadedVideo, setUploadedVideo] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [mode, setMode] = useState<'automatic' | 'manual'>('automatic');
  const [students, setStudents] = useState<Student[]>([]);
  const [manualAttendance, setManualAttendance] = useState<Map<string, 'present' | 'absent'>>(new Map());
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  
  const [teachingPlan, setTeachingPlan] = useState<TeachingPlan | null>(null);
  
  const [selectedWeek, setSelectedWeek] = useState<string | undefined>(undefined);
  const [selectedTopic, setSelectedTopic] = useState<string | undefined>(undefined);
  
  const resetState = useCallback(() => {
      setAttendanceResult([]);
      setUploadedImages([]);
      setUploadedVideo(null);
      setSelectedWeek(undefined);
      setSelectedTopic(undefined);
      setIsLoading(false);
      setIsSubmitting(false);
  }, []);

  useEffect(() => {
    async function loadBatchData() {
      if (!selectedBatch || !user) return;
      
      resetState();
      
      const today = new Date().toISOString().split('T')[0];
      
      const { data: todaysAttendanceData, error: attendanceError } = await supabase
        .from('attendance')
        .select('*')
        .eq('batch_id', selectedBatch.id)
        .eq('date', today)
        .single();
      
      if (attendanceError && attendanceError.code !== 'PGRST116') { // 'PGRST116' is "No rows found"
        console.error("Error fetching today's attendance", attendanceError);
      }

      const hasBeenSubmittedToday = !!todaysAttendanceData;
      setIsSubmitted(hasBeenSubmittedToday);
      
      if (todaysAttendanceData?.topic_id) {
        setSelectedTopic(todaysAttendanceData.topic_id);
      }

      const { data: studentBatches, error: studentsError } = await supabase
        .from('student_batches')
        .select('profiles(*)')
        .eq('batch_id', selectedBatch.id);

      if (studentsError) {
        toast({ variant: 'destructive', title: 'Error', description: "Could not fetch students for this batch." });
        setStudents([]);
      } else {
        const studentList: Student[] = studentBatches?.map(sb => {
          const profile = sb.profiles as Profile;
          return {
            studentId: profile?.id || '',
            studentName: profile?.full_name || 'Unknown Student',
            department: profile?.department || '',
            avatarUrl: profile?.avatar_url || '',
            rollNumber: profile?.roll_number || '',
          }
        }).filter((p): p is Student => !!p.studentId) || [];
        setStudents(studentList);

        const initialManualAttendance = new Map<string, 'present' | 'absent'>();
        if(hasBeenSubmittedToday && todaysAttendanceData && todaysAttendanceData.attendance_records) {
          const records = (todaysAttendanceData.attendance_records as unknown) as {student_id: string, status: 'present' | 'absent', student_name: string, student_avatar: string, roll_number: string}[];
          const fullRecords = records.map(r => ({
            student: {
              studentId: r.student_id,
              studentName: r.student_name,
              avatarUrl: r.student_avatar,
              rollNumber: r.roll_number
            },
            status: r.status,
          }));
          fullRecords.forEach(record => {
            initialManualAttendance.set(record.student.studentId, record.status);
          });
          setAttendanceResult(fullRecords);
        } else {
          studentList.forEach(student => {
              initialManualAttendance.set(student.studentId, 'absent');
          });
        }
        setManualAttendance(initialManualAttendance);
      }
      
      const plan = await getTeachingPlanForBatch(selectedBatch.id);
      setTeachingPlan(plan);
      
      if (plan && plan.weekly_plans) {
         if (todaysAttendanceData?.topic_id) {
            for (const week of (plan.weekly_plans as WeeklyPlan[] || [])) {
                if (week.topics.some(t => t.id === todaysAttendanceData.topic_id)) {
                    setSelectedWeek(week.week.toString());
                    break;
                }
            }
        }
      }
    }
    loadBatchData();
  }, [selectedBatch, user, toast, resetState]);

  const handleTakeAttendance = async () => {
    if (!selectedBatch) return;
    if (uploadedImages.length === 0 && !uploadedVideo) {
      toast({ variant: "destructive", title: "No Media", description: "Please upload at least one class photo or a video." });
      return;
    }
    setIsLoading(true);
    setAttendanceResult([]);
    try {
      if (students.length === 0) {
        toast({ variant: "destructive", title: "No Students", description: "There are no students in this batch." });
        setIsLoading(false);
        return;
      }

      const result = await takeAttendanceAction(students, uploadedImages, uploadedVideo);
      
      if (result.success && result.records) {
        setAttendanceResult(result.records);
        toast({ title: "Attendance Processed", description: `Facial recognition is complete. Review and submit.` });
      } else {
        toast({ variant: "destructive", title: "Face Detection Failed", description: result.message || "Could not detect faces." });
      }
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Error", description: "Failed to process attendance." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = (studentId: string, newStatus: boolean) => {
    const statusValue = newStatus ? 'present' : 'absent';
    if (mode === 'automatic') {
        setAttendanceResult((prev) =>
            prev.map((record) => record.student.studentId === studentId ? { ...record, status: statusValue } : record)
        );
    } else {
        const updatedManualAttendance = new Map(manualAttendance.set(studentId, statusValue));
        setManualAttendance(updatedManualAttendance);
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const imagePromises = Array.from(files).map(file => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      });
      Promise.all(imagePromises).then(newImages => {
        setUploadedImages(prev => [...prev, ...newImages]);
        setAttendanceResult([]);
        setUploadedVideo(null);
      });
    }
  };

  const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedVideo(reader.result as string);
        setAttendanceResult([]);
        setUploadedImages([]);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerImageUpload = () => imageInputRef.current?.click();
  const triggerVideoUpload = () => videoInputRef.current?.click();

  const confirmAndSubmit = async () => {
    if (!selectedBatch || !selectedTopic) return;

    let recordsToSubmit: {student: Student, status: 'present' | 'absent'}[];
    
    if (mode === 'manual') {
        recordsToSubmit = students.map(student => ({
            student: student,
            status: manualAttendance.get(student.studentId) || 'absent',
        }));
    } else {
        recordsToSubmit = attendanceResult.map(record => ({
            student: record.student,
            status: record.status,
        }));
    }
    
    if (recordsToSubmit.length === 0) {
        toast({ variant: "destructive", title: "No Records", description: "No attendance records to submit." });
        setIsConfirmOpen(false);
        return;
    }
    
    setIsSubmitting(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const attendanceData = {
          attendance_records: recordsToSubmit.map(r => ({ student_id: r.student.studentId, status: r.status, student_name: r.student.studentName, student_avatar: r.student.avatarUrl, roll_number: r.student.rollNumber })),
          topic_id: selectedTopic,
          batch_id: selectedBatch.id,
          date: today,
      };

      const { error } = await supabase.from('attendance').upsert(attendanceData, { onConflict: 'date, batch_id' });
      
      if (error) throw error;
      
      setIsSubmitted(true);
      toast({ title: "Attendance Submitted", description: `Records for ${selectedBatch.name} have been finalized.` });
    } catch (e: any) {
       toast({ variant: "destructive", title: "Submission Failed", description: e.message || "Could not save records." });
    }
    setIsConfirmOpen(false);
    setIsSubmitting(false);
  }
  
  const handleWeekChange = (weekValue: string) => {
    setSelectedWeek(weekValue);
    setSelectedTopic(undefined);
  };

  if (!selectedBatch) return null;

  const weeklyPlans = (teachingPlan?.weekly_plans as WeeklyPlan[]) || [];
  const topicsForSelectedWeek = weeklyPlans.find(w => w.week === parseInt(selectedWeek || '0'))?.topics ?? [];
  const isAttendanceDisabled = !selectedTopic || isSubmitted;

  const renderAutomaticTaker = () => (
    <div className="space-y-4 text-center">
       {uploadedImages.length > 0 && (
          <Carousel className="w-full max-w-lg mx-auto">
              <CarouselContent><CarouselItem><div className="relative aspect-video rounded-lg overflow-hidden bg-muted"><Image src={uploadedImages[0]} alt="Uploaded class photo" fill style={{ objectFit: 'cover' }} /></div></CarouselItem></CarouselContent>
          </Carousel>
      )}
      {uploadedVideo && (
          <div className="relative w-full max-w-lg mx-auto aspect-video rounded-lg overflow-hidden border bg-muted">
              <video ref={videoRef} src={uploadedVideo} controls className="w-full h-full object-cover" />
          </div>
      )}
      {uploadedImages.length === 0 && !uploadedVideo && (
           <div className="relative w-full max-w-lg mx-auto aspect-video rounded-lg border-2 border-dashed border-muted-foreground/30 flex items-center justify-center bg-muted">
              <div className="text-muted-foreground flex flex-col items-center gap-2">
                  <Camera className="w-10 h-10" />
                  <p>Upload media to begin</p>
              </div>
          </div>
      )}

      <input type="file" ref={imageInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" multiple disabled={isAttendanceDisabled || attendanceResult.length > 0} />
      <input type="file" ref={videoInputRef} onChange={handleVideoUpload} className="hidden" accept="video/*" disabled={isAttendanceDisabled || attendanceResult.length > 0} />
      
      <div className="flex gap-2 justify-center">
          <Button variant="outline" onClick={triggerImageUpload} disabled={isAttendanceDisabled || attendanceResult.length > 0}><Upload className="mr-2 h-4 w-4" /> Photos</Button>
          <Button variant="outline" onClick={triggerVideoUpload} disabled={isAttendanceDisabled || attendanceResult.length > 0}><Video className="mr-2 h-4 w-4" /> Video</Button>
      </div>
       <Button onClick={handleTakeAttendance} disabled={isLoading || (uploadedImages.length === 0 && !uploadedVideo) || isAttendanceDisabled || attendanceResult.length > 0}>
          {isLoading ? <><Loader className="mr-2 animate-spin" /> Analyzing...</> : <><CheckCircle2 className="mr-2 h-4 w-4" /> Process Media</>}
      </Button>
  </div>
  );
  
  const renderManualTaker = () => (
     <div className="space-y-4">
        <p className="text-sm text-muted-foreground text-center">Mark each student as present or absent manually.</p>
        {students.length > 0 ? (
            <div className="max-h-96 overflow-y-auto rounded-md border">
                <Table>
                    <TableHeader className="sticky top-0 bg-muted/95 backdrop-blur-sm">
                        <TableRow>
                          <TableHead>Student</TableHead>
                          <TableHead>Roll No.</TableHead>
                          <TableHead className="text-right">Mark Attendance</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {students.map((student) => (
                            <TableRow key={student.studentId}>
                                <TableCell className="font-medium">{student.studentName}</TableCell>
                                <TableCell className="text-muted-foreground">{student.rollNumber}</TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        <span>A</span>
                                        <Switch checked={manualAttendance.get(student.studentId) === 'present'} onCheckedChange={(checked) => handleStatusChange(student.studentId, checked)} disabled={isAttendanceDisabled} />
                                        <span>P</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        ) : (
            <p className="text-center text-muted-foreground py-10">No students in this batch.</p>
        )}
    </div>
  );

  const renderResults = () => {
    const records = mode === 'automatic' ? attendanceResult : students.map(s => ({ student: s, status: manualAttendance.get(s.studentId) || 'absent' }));

    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground text-center">
          {isSubmitted ? "Attendance has been submitted." : "Review and manually adjust records as needed."}
        </p>
        <div className="max-h-[50vh] overflow-y-auto rounded-md border">
          <Table>
            <TableHeader className="sticky top-0 bg-muted/95 backdrop-blur-sm">
              <TableRow><TableHead>Student</TableHead><TableHead className="text-center">Status</TableHead><TableHead className="text-right">Override</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {records.map((record) => (
                <TableRow key={record.student.studentId}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8"><AvatarImage src={record.student.avatarUrl} /><AvatarFallback>{record.student.studentName.charAt(0)}</AvatarFallback></Avatar>
                      <span className="font-medium">{record.student.studentName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={record.status === 'present' ? 'default' : 'destructive'} className="bg-opacity-20 border-opacity-50 text-foreground">
                      {record.status === 'present' ? <CheckCircle2 className="mr-2 text-green-500" /> : <XCircle className="mr-2 text-red-500" />}
                      {record.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                     <Switch checked={record.status === 'present'} onCheckedChange={(checked) => handleStatusChange(record.student.studentId, checked)} disabled={isSubmitted} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  };

  const showResults = (mode === 'automatic' && attendanceResult.length > 0) || (isSubmitted && attendanceResult.length > 0);

  const renderTopicSelection = () => {
    if (teachingPlan && weeklyPlans.length > 0) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div className="grid gap-2">
            <Label>Week</Label>
            <Select value={selectedWeek} onValueChange={handleWeekChange} disabled={isSubmitted}>
              <SelectTrigger><SelectValue placeholder="Select a week" /></SelectTrigger>
              <SelectContent>
                {weeklyPlans.map(week => (
                  <SelectItem key={week.week} value={week.week.toString()}>Week {week.week}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>Lecture Topic</Label>
            <Select value={selectedTopic} onValueChange={setSelectedTopic} disabled={!selectedWeek || isSubmitted}>
              <SelectTrigger><SelectValue placeholder="Select a topic" /></SelectTrigger>
              <SelectContent>
                {(topicsForSelectedWeek as WeeklyPlan['topics'])?.map(topic => (
                  <SelectItem key={topic.id} value={topic.id}>{topic.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      );
    }

    return (
      <div className="text-center text-muted-foreground p-6 border rounded-lg bg-muted/50">
        <BookOpen className="mx-auto h-10 w-10 mb-2" />
        <p className="font-semibold">No teaching plan found for this batch.</p>
        <p className="text-sm">Please create a teaching plan on the 'Lecture Topics' page first.</p>
      </div>
    );
  };

  return (
      <Card>
        <CardHeader>
          <CardTitle>Action Center: Today's Attendance</CardTitle>
          <CardDescription>
            {isSubmitted
              ? `Attendance for ${selectedBatch.name} has been submitted for today.`
              : 'Select a lecture and take attendance for your class.'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {renderTopicSelection()}
          
          {isAttendanceDisabled ? (
             <div className="text-center text-muted-foreground p-6 border-2 border-dashed rounded-lg">
                {isSubmitted ? (
                   <>
                    <p>Today's attendance is finalized.</p>
                    {showResults && renderResults()}
                   </>
                ) : (
                    <p>Select a lecture topic above to begin.</p>
                )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-center gap-2 p-1 bg-muted rounded-full">
                  <Button variant={mode === 'automatic' ? 'secondary' : 'ghost'} onClick={() => setMode('automatic')} className="flex-1 rounded-full"><Bot className="mr-2 h-4 w-4" /> Automatic</Button>
                  <Button variant={mode === 'manual' ? 'secondary' : 'ghost'} onClick={() => setMode('manual')} className="flex-1 rounded-full"><Edit className="mr-2 h-4 w-4" /> Manual</Button>
              </div>
              
              {mode === 'automatic' ? (
                showResults ? renderResults() : renderAutomaticTaker()
              ) : (
                showResults && attendanceResult.length > 0 ? renderResults() : renderManualTaker()
              )}
            </div>
          )}

        </CardContent>
        {!isSubmitted && (students.length > 0) && ((mode === 'manual' && !!selectedTopic) || (mode === 'automatic' && showResults)) && (
          <CardFooter className="justify-end border-t pt-6">
              <Button size="lg" onClick={() => setIsConfirmOpen(true)} disabled={isSubmitting}>
                  {isSubmitting ? <Loader className="mr-2 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                  Submit Attendance
              </Button>
          </CardFooter>
        )}
         <ConfirmationDialog
            open={isConfirmOpen}
            onOpenChange={setIsConfirmOpen}
            onConfirm={confirmAndSubmit}
            title="Submit Attendance?"
            description="Are you sure? This action cannot be undone for today."
        />
      </Card>
  );
}
