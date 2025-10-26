
'use client';

import { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, CalendarIcon, Loader, GraduationCap, BookOpen, History } from 'lucide-react';
import { format } from 'date-fns';
import { DailyAttendance, Student } from '@/lib/definitions';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useBatch } from '@/context/batch-context';
import { TeachingPlan } from '@/lib/topics-db';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useUser } from '@/context/user-context';
import { supabase } from '@/lib/supabase/client';

type JoinedBatchInfo = {
  id: number;
  name: string;
};

type BatchHistoryRecord = {
  date: string;
  status: 'present' | 'absent';
};

export default function AttendancePage() {
  const { selectedBatch } = useBatch();
  const { user } = useUser();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [dailyAttendance, setDailyAttendance] = useState<DailyAttendance | null>(null);
  const [loading, setLoading] = useState(false);
  const [teachingPlan, setTeachingPlan] = useState<TeachingPlan | null>(null);
  const [studentRecords, setStudentRecords] = useState<{batchName: string, date: string, status: 'present' | 'absent'}[]>([]);
  
  // New state for student batch history view
  const [joinedBatches, setJoinedBatches] = useState<JoinedBatchInfo[]>([]);
  const [historyBatchId, setHistoryBatchId] = useState<string | null>(null);
  const [batchHistory, setBatchHistory] = useState<BatchHistoryRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [lastFive, setLastFive] = useState<{ date: string; status: 'present' | 'absent' }[]>([]);

  useEffect(() => {
    if (user?.role === 'student') {
        const fetchJoinedBatches = async () => {
            if (!user) return;
            const { data, error } = await supabase
                .from('student_batches')
                .select('batches(id, name)')
                .eq('student_id', user.id);

            if (error) {
                console.error("Error fetching joined batches:", error);
            } else {
                const batches = data.map(item => item.batches).filter(Boolean) as JoinedBatchInfo[];
                setJoinedBatches(batches);
                if(batches.length > 0 && !historyBatchId) {
                    setHistoryBatchId(batches[0].id.toString());
                }
            }
        };
        fetchJoinedBatches();
    }
  }, [user, historyBatchId]);

  useEffect(() => {
    if (selectedBatch) {
       const savedPlan = localStorage.getItem(`teaching-plan-${selectedBatch.name}`);
        if (savedPlan) {
          setTeachingPlan(JSON.parse(savedPlan));
        } else {
          setTeachingPlan(null);
        }
    }
  }, [selectedBatch]);


  const fetchRecordsForDate = async (selectedDate: Date) => {
    setLoading(true);
    const dateString = format(selectedDate, 'yyyy-MM-dd');

    try {
        if (user?.role === 'teacher' && selectedBatch) {
            const { data: attendanceData, error } = await supabase
              .from('attendance')
              .select('attendance_records, topic_id')
              .eq('batch_id', selectedBatch.id)
              .eq('date', dateString)
              .single();
            
            if (error && error.code !== 'PGRST116') throw error;

            if (attendanceData) {
                const records = (attendanceData.attendance_records as unknown as {student_id:string, status: 'present'|'absent', student_name:string, student_avatar: string, roll_number:string}[]) || [];
                setDailyAttendance({
                    records: records.map(r => ({
                        student: {
                            studentId: r.student_id,
                            studentName: r.student_name,
                            avatarUrl: r.student_avatar,
                            rollNumber: r.roll_number,
                        },
                        status: r.status,
                    })),
                    topicId: attendanceData.topic_id || undefined,
                });
            } else {
                setDailyAttendance(null);
            }
        } else if (user?.role === 'student') {
             const { data: studentBatchesData } = await supabase
              .from('student_batches')
              .select('batch_id')
              .eq('student_id', user.id);
            
            const batchIds = studentBatchesData?.map(sb => sb.batch_id) || [];
            
            const { data: attendanceData, error } = await supabase
                .from('attendance')
                .select('attendance_records, batch_id, batches(name)')
                .in('batch_id', batchIds)
                .eq('date', dateString);

            if(error) throw error;
            
            const history: {batchName: string, date: string, status: 'present' | 'absent'}[] = [];
            if (attendanceData) {
                attendanceData.forEach(day => {
                    const records = day.attendance_records as { student_id: string; status: 'present' | 'absent' }[] | null;
                    const studentRec = records?.find(r => r.student_id === user.id);
                    if (studentRec) {
                        history.push({ 
                            batchName: day.batches?.name || 'Unknown Batch', 
                            date: format(new Date(dateString), 'PPP'), 
                            status: studentRec.status 
                        });
                    }
                });
            }
            setStudentRecords(history);
            setDailyAttendance(null); // Clear teacher-specific state
        }
    } catch (error: any) {
      console.error("Failed to parse records from Supabase", error);
      setDailyAttendance(null);
      setStudentRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchBatchHistory = async (batchId: string) => {
    if (!user?.id) return;
    setLoadingHistory(true);
    
    const { data, error } = await supabase
        .from('attendance')
        .select('date, attendance_records')
        .eq('batch_id', parseInt(batchId));

    if (error) {
      console.error("Failed to fetch batch history", error);
      setBatchHistory([]);
      setLastFive([]);
      setLoadingHistory(false);
      return;
    }

    const history: BatchHistoryRecord[] = [];
    if (data) {
        data.forEach(day => {
            const records = day.attendance_records as { student_id: string; status: 'present' | 'absent' }[] | null;
            const studentRecord = records?.find(r => r.student_id === user.id);
            if (studentRecord) {
                history.push({ date: day.date, status: studentRecord.status });
            }
        });
    }

    history.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setBatchHistory(history);
    setLastFive(history.slice(0, 5));
    setLoadingHistory(false);
  };


  useEffect(() => {
    if (date) {
      fetchRecordsForDate(date);
    } else {
      setDailyAttendance(null);
      setStudentRecords([]);
    }
  }, [date, selectedBatch, user]);

  useEffect(() => {
    if (historyBatchId) {
      fetchBatchHistory(historyBatchId);
    }
  }, [historyBatchId, user]);


  const handleDateSelect = async (selectedDate: Date | undefined) => {
    if (!selectedDate) return;
    setDate(selectedDate);
  };

  const isTeacher = user?.role === 'teacher';
  const records = dailyAttendance?.records ?? [];
  const topic = (teachingPlan?.weekly_plans as WeeklyPlan[])
    ?.flatMap(w => w.topics)
    .find(t => t.id === dailyAttendance?.topicId);

  if (!selectedBatch && isTeacher) {
     return (
        <div className="flex h-full items-center justify-center">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground" />
                    <CardTitle>Select a Batch</CardTitle>
                    <CardDescription>Please select a batch from your dashboard to view attendance records.</CardDescription>
                </CardHeader>
            </Card>
        </div>
    );
  }

  const renderTeacherView = () => (
      <div className="grid gap-6 lg:grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle>Select a Date</CardTitle>
            <CardDescription>
              {`View attendance records for ${selectedBatch!.name} on a specific day.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Calendar
              mode="single"
              selected={date}
              onSelect={handleDateSelect}
              className="rounded-md border p-0"
              disabled={(d) => d > new Date() || d < new Date('2024-01-01')}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>
                  Attendance for {date ? format(date, 'PPP') : '...'}
                </CardTitle>
                <CardDescription>
                  {loading
                    ? 'Loading records...'
                    : `Showing ${records.length} student records for ${selectedBatch!.name}.`}
                </CardDescription>
              </div>
              {topic && (
                <Badge variant="outline" className="flex items-center gap-2 p-2 text-sm">
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                  {topic.title}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
                <Loader className="w-16 h-16 text-muted-foreground/50 animate-spin" />
                <p>Loading Records...</p>
              </div>
            ) : records.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((record) => (
                    <TableRow key={record.student.studentId}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage
                              src={record.student.avatarUrl}
                            />
                            <AvatarFallback>
                              {record.student.studentName?.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="font-medium">
                            {record.student.studentName}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant={
                            record.status === 'present' ? 'default' : 'destructive'
                          }
                          className="bg-opacity-20 border-opacity-50 text-foreground"
                        >
                          {record.status === 'present' ? (
                            <CheckCircle2 className="mr-2 text-green-500" />
                          ) : (
                            <XCircle className="mr-2 text-red-500" />
                          )}
                          {record.status === 'present' ? 'Present' : 'Absent'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
                <CalendarIcon className="w-16 h-16 text-muted-foreground/50" />
                <p>No attendance records found for this date.</p>
                {isTeacher && <p className="text-sm text-muted-foreground/70">Try submitting attendance on the Dashboard page first for the '{selectedBatch!.name}' batch.</p>}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
  );

  const renderStudentView = () => (
    <Tabs defaultValue="daily" className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="daily">
          <CalendarIcon className="mr-2 h-4 w-4" /> Daily View
        </TabsTrigger>
        <TabsTrigger value="history">
          <History className="mr-2 h-4 w-4" /> Batch History
        </TabsTrigger>
      </TabsList>
      <TabsContent value="daily" className="mt-4">
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Select a Date</CardTitle>
              <CardDescription>View your attendance records on a specific day.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Calendar
                mode="single"
                selected={date}
                onSelect={handleDateSelect}
                className="rounded-md border p-0"
                disabled={(d) => d > new Date() || d < new Date('2024-01-01')}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                Your Attendance for {date ? format(date, 'PPP') : '...'}
              </CardTitle>
              <CardDescription>
                {loading ? 'Loading your records...' : `Your attendance status across all classes for this day.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
                  <Loader className="w-16 h-16 text-muted-foreground/50 animate-spin" />
                  <p>Loading Records...</p>
                </div>
              ) : studentRecords.length > 0 ? (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Batch</TableHead>
                            <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {studentRecords.map((record, index) => (
                            <TableRow key={index}>
                                <TableCell className="font-medium">{record.batchName}</TableCell>
                                <TableCell className="text-right">
                                    <Badge
                                        variant={ record.status === 'present' ? 'default' : 'destructive' }
                                        className="bg-opacity-20 border-opacity-50 text-foreground"
                                    >
                                        {record.status === 'present' ? <CheckCircle2 className="mr-2 text-green-500" /> : <XCircle className="mr-2 text-red-500" />}
                                        {record.status === 'present' ? 'Present' : 'Absent'}
                                    </Badge>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
              ) : (
                <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
                  <CalendarIcon className="w-16 h-16 text-muted-foreground/50" />
                  <p>No attendance record found for you on this date.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </TabsContent>
      <TabsContent value="history" className="mt-4">
         <Card>
            <CardHeader>
              <CardTitle>Batch Attendance History</CardTitle>
              <CardDescription>View your full attendance history for a specific batch.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-2 max-w-sm">
                  <Label>Select a Batch</Label>
                  <Select value={historyBatchId || ''} onValueChange={setHistoryBatchId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a batch..." />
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

                {lastFive.length > 0 && (
                  <div className="space-y-2">
                    <Label>Last 5 Classes</Label>
                    <TooltipProvider>
                      <div className="flex items-center gap-2 p-2 rounded-md border bg-muted">
                        {lastFive.map((record, index) => (
                          <Tooltip key={index}>
                            <TooltipTrigger>
                              {record.status === 'present' ? (
                                <CheckCircle2 className="h-5 w-5 text-green-500" />
                              ) : (
                                <XCircle className="h-5 w-5 text-red-500" />
                              )}
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{new Date(record.date).toLocaleDateString()}: {record.status}</p>
                            </TooltipContent>
                          </Tooltip>
                        ))}
                        {lastFive.length < 5 && Array(5 - lastFive.length).fill(0).map((_, i) => (
                          <div key={`placeholder-${i}`} className="h-5 w-5 rounded-full bg-background" />
                        ))}
                      </div>
                    </TooltipProvider>
                  </div>
                )}

                {loadingHistory ? (
                   <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
                    <Loader className="w-16 h-16 text-muted-foreground/50 animate-spin" />
                    <p>Loading History...</p>
                  </div>
                ) : batchHistory.length > 0 ? (
                  <div className="max-h-96 overflow-y-auto rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {batchHistory.map((record) => (
                          <TableRow key={record.date}>
                            <TableCell>{new Date(record.date).toLocaleDateString()}</TableCell>
                            <TableCell className="text-right">
                              <Badge
                                  variant={ record.status === 'present' ? 'default' : 'destructive' }
                                  className="bg-opacity-20 border-opacity-50 text-foreground"
                              >
                                  {record.status === 'present' ? <CheckCircle2 className="mr-2 text-green-500" /> : <XCircle className="mr-2 text-red-500" />}
                                  {record.status === 'present' ? 'Present' : 'Absent'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
                    <History className="w-16 h-16 text-muted-foreground/50" />
                    <p>No class held yet.</p>
                    <p className="text-sm text-muted-foreground/70">Attendance has not been recorded for this batch.</p>
                  </div>
                )}
            </CardContent>
         </Card>
      </TabsContent>
    </Tabs>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-1">
      {isTeacher ? renderTeacherView() : renderStudentView()}
    </div>
  );
}
