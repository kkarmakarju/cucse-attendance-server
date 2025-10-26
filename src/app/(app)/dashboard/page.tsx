

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader, GraduationCap, Users, KeyRound, Check } from 'lucide-react';
import type { Batch, Profile, StudentBatch, Json } from '@/lib/definitions';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/context/user-context';
import { supabase } from '@/lib/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { TeacherActionCenter } from './_components/teacher-action-center';
import { TeacherDashboardStats } from './_components/teacher-dashboard-stats';
import { StudentDashboardOverview } from './_components/student-dashboard-overview';
import { useBatch } from '@/context/batch-context';
import { BatchCodeManager } from './_components/batch-code-manager';
import { AttendanceThresholdManager } from './_components/attendance-threshold-manager';

type TodaysAttendanceRecord = {
  record: { status: 'present' | 'absent' };
  batch: Batch;
};

type JoinedBatchInfo = {
  batch: Batch;
  attendancePercentage: number | null;
};

function TeacherDashboard() {
  return (
    <div className="grid auto-rows-max items-start gap-4 md:gap-8 lg:col-span-2">
        <TeacherDashboardStats />
        <div className="grid gap-4 md:grid-cols-2">
            <BatchCodeManager />
            <AttendanceThresholdManager />
        </div>
        <TeacherActionCenter />
    </div>
  );
}

function StudentDashboard() {
  const [attendanceRecords, setAttendanceRecords] = useState<TodaysAttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [batchCode, setBatchCode] = useState('');
  const { user, loading: userLoading } = useUser();
  const { toast } = useToast();
  const [joinedBatches, setJoinedBatches] = useState<JoinedBatchInfo[]>([]);

  const fetchStudentData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    try {
        const { data: studentBatchesData, error: studentBatchesError } = await supabase
            .from('student_batches')
            .select('*, batches!inner(*)')
            .eq('student_id', user.id);

        if (studentBatchesError) throw studentBatchesError;
        
        const validStudentBatches = studentBatchesData as StudentBatch[];

        const today = new Date().toISOString().split('T')[0];
        let allRecords: TodaysAttendanceRecord[] = [];

        for (const sb of validStudentBatches) {
            const batch = sb.batches;
            if (!batch) continue;

            const { data: dailyAttendance, error: attendanceError } = await supabase
                .from('attendance')
                .select('attendance_records')
                .eq('batch_id', batch.id)
                .eq('date', today)
                .maybeSingle();

            if (attendanceError && attendanceError.code !== 'PGRST116') { // PGRST116: No rows found
                console.warn(`Could not fetch attendance for batch ${batch.name}:`, attendanceError.message);
                continue;
            }

            if (dailyAttendance && dailyAttendance.attendance_records) {
                const userRecord = ((dailyAttendance.attendance_records as unknown) as { student_id: string, status: 'present' | 'absent' }[])
                    .find(record => record.student_id === user.id);
                if (userRecord) {
                    allRecords.push({
                        record: { status: userRecord.status },
                        batch: batch,
                    });
                }
            }
        }
        setAttendanceRecords(allRecords);

        let userJoinedBatches: JoinedBatchInfo[] = [];
        for (const sb of validStudentBatches) {
            const batch = sb.batches;
            if (!batch) continue;

            const { data: allAttendance, error: allAttendanceError } = await supabase
                .from('attendance')
                .select('attendance_records')
                .eq('batch_id', batch.id);

            if (allAttendanceError) {
                console.warn(`Could not fetch all attendance for batch ${batch.name}:`, allAttendanceError.message);
                userJoinedBatches.push({ batch: batch, attendancePercentage: null });
                continue;
            }
            
            let presentCount = 0;
            let absentCount = 0;

            if (allAttendance) {
              for (const dailyRecord of allAttendance) {
                  if (dailyRecord.attendance_records) {
                    const studentRecord = ((dailyRecord.attendance_records as unknown) as { student_id: string, status: 'present' | 'absent' }[])
                        ?.find(r => r.student_id === user.id);
                    if (studentRecord) {
                        if (studentRecord.status === 'present') presentCount++;
                        else absentCount++;
                    }
                  }
              }
            }
            const total = presentCount + absentCount;
            const attendancePercentage = total > 0 ? Math.round((presentCount / total) * 100) : null;
            userJoinedBatches.push({ batch: batch, attendancePercentage });
        }
        setJoinedBatches(userJoinedBatches);

    } catch (error: any) {
      console.error("Failed to load student data:", error);
      toast({ variant: 'destructive', title: 'Error', description: `Could not fetch your data. ${error.message || ''}` });
       setJoinedBatches([]);
       setAttendanceRecords([]);
    } finally {
        setLoading(false);
    }
  }, [user, toast]);
  
  useEffect(() => {
    if (!userLoading && user) {
      fetchStudentData();
    }
    if (!userLoading && !user) {
      setLoading(false);
    }
  }, [user, userLoading, fetchStudentData]);
  
  const handleJoinBatch = async () => {
    if (!batchCode.trim() || !user) {
      toast({
        variant: "destructive",
        title: "Invalid Code",
        description: "Please enter a valid batch code.",
      });
      return;
    }

    const { data: batch, error: batchError } = await supabase
      .from('batches')
      .select('*')
      .eq('code', batchCode.trim())
      .single();

    if (batchError || !batch) {
       toast({
        variant: "destructive",
        title: "Join Failed",
        description: "The batch code is invalid. Please check and try again.",
      });
      return;
    }
    
    const { error: insertError } = await supabase
      .from('student_batches')
      .insert({ student_id: user.id, batch_id: batch.id });

    if (insertError) {
       if (insertError.code === '23505') { // unique constraint violation
         toast({
          title: "Already Enrolled",
          description: `You are already enrolled in ${batch.name}.`,
        });
      } else {
         toast({
          variant: "destructive",
          title: "Join Failed",
          description: insertError.message,
        });
      }
    } else {
      await fetchStudentData();
      toast({
        title: "Success!",
        description: `You have successfully joined ${batch.name}.`,
      });
      setBatchCode('');
    }
  };


  if (loading || userLoading) {
    return <div className="flex items-center justify-center h-full"><Loader className="animate-spin" /></div>;
  }
  
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Join a Class</CardTitle>
          <CardDescription>Enter the batch code provided by your teacher to join a class.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="relative w-full sm:flex-1">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    placeholder="Enter Batch Code"
                    className="pl-10"
                    value={batchCode}
                    onChange={(e) => setBatchCode(e.target.value)}
                  />
              </div>
              <Button onClick={handleJoinBatch} className="w-full sm:w-auto">
                <Check className="mr-2" />
                Join Class
              </Button>
          </div>
        </CardContent>
      </Card>

      <StudentDashboardOverview joinedBatches={joinedBatches} todaysAttendance={attendanceRecords} />
    </div>
  );
}


export default function DashboardPage() {
  const { user, loading } = useUser();
  const { selectedBatch } = useBatch();

  if (loading) {
    return <div className="flex items-center justify-center h-full"><Loader className="animate-spin" /></div>;
  }

  if (!user) {
    return null;
  }

  if (user.role === 'teacher' && !selectedBatch) {
    return (
        <div className="flex h-full items-center justify-center">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground" />
                    <CardTitle>Welcome, {user.full_name || 'Teacher'}!</CardTitle>
                    <CardDescription>Please select a batch from the side panel to get started.</CardDescription>
                </CardHeader>
            </Card>
        </div>
    );
  }

  return (
     <div className="container mx-auto p-0 sm:p-0">
        {user.role === 'teacher' ? <TeacherDashboard /> : <StudentDashboard />}
    </div>
  );
}
