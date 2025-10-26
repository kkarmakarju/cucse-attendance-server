

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { generateClassRoster } from "@/ai/flows/generate-class-roster";
import { DailyAttendance, Student, Profile } from "@/lib/definitions";
import { MoreHorizontal, Loader, Users, GraduationCap, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { ViewStudentDetailsDialog } from './_components/view-student-details-dialog';
import { useToast } from '@/hooks/use-toast';
import { useBatch } from '@/context/batch-context';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { supabase } from '@/lib/supabase/client';
import { useUser } from '@/context/user-context';
import { Progress } from '@/components/ui/progress';

type JoinedBatchInfo = {
  name: string;
};

type StudentWithAttendance = Student & {
  attendancePercentage: number;
};

function TeacherStudentsPage() {
  const { selectedBatch } = useBatch();
  const [students, setStudents] = useState<StudentWithAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const getStudentsForBatch = async () => {
      if (!selectedBatch) {
        setStudents([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const { data: studentBatches, error: studentsError } = await supabase
            .from('student_batches')
            .select('profiles(*)')
            .eq('batch_id', selectedBatch.id);

        if (studentsError) throw studentsError;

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
        
        const { data: allAttendance, error: allAttendanceError } = await supabase
            .from('attendance')
            .select('attendance_records')
            .eq('batch_id', selectedBatch.id);

        if (allAttendanceError) throw allAttendanceError;

        const studentsWithAttendance: StudentWithAttendance[] = studentList.map(student => {
          let attendedClasses = 0;
          let totalClasses = 0;

          if (allAttendance) {
            for (const dailyRecord of allAttendance) {
                const records = dailyRecord.attendance_records as { student_id: string, status: string }[] | null;
                if (records) {
                    const studentRecord = records.find(r => r.student_id === student.studentId);
                    if (studentRecord) {
                        totalClasses++;
                        if (studentRecord.status === 'present') {
                            attendedClasses++;
                        }
                    }
                }
            }
          }
          
          const attendancePercentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;
          return { ...student, attendancePercentage };
        });

        setStudents(studentsWithAttendance);

      } catch (e: any) {
        console.error("Failed to load students", e);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Could not load student data for this batch. " + e.message,
        });
        setStudents([]);
      } finally {
        setLoading(false);
      }
    };

    getStudentsForBatch();
  }, [selectedBatch, toast]);
  
  const handleViewDetails = (student: Student) => {
    setSelectedStudent(student);
    setIsViewOpen(true);
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (!selectedBatch) return;

     const { error } = await supabase
      .from('student_batches')
      .delete()
      .eq('student_id', studentId)
      .eq('batch_id', selectedBatch.id);

    if (error) {
       toast({
        variant: "destructive",
        title: "Error Deleting Student",
        description: error.message,
      });
    } else {
      setStudents(prev => prev.filter(s => s.studentId !== studentId));
      toast({
        title: "Student Deleted",
        description: "The student has been removed from this batch.",
      });
    }
  };
  
  if (!selectedBatch) {
    return (
        <div className="flex h-full items-center justify-center">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground" />
                    <CardTitle>Select a Batch</CardTitle>
                    <CardDescription>Please select a batch from the left panel to view students.</CardDescription>
                </CardHeader>
            </Card>
        </div>
    );
  }

  const minAttendance = selectedBatch.min_attendance_percentage || 75;

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
              <div>
                  <CardTitle>Student Roster for {selectedBatch.name}</CardTitle>
                  <CardDescription>Manage your class roster. Add, edit, or view student details.</CardDescription>
              </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
             <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
              <Loader className="w-16 h-16 text-muted-foreground/50 animate-spin" />
              <p>Loading Students...</p>
            </div>
          ) : students.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Roll No.</TableHead>
                  <TableHead>Attendance</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((student) => (
                  <TableRow key={student.studentId}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={student.avatarUrl} />
                          <AvatarFallback>{student.studentName.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex items-center gap-2">
                            <span className="font-medium">{student.studentName}</span>
                             {student.attendancePercentage < minAttendance && (
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger>
                                            <AlertTriangle className="h-4 w-4 text-destructive" />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Warning: Attendance is below {minAttendance}% at {student.attendancePercentage}%.</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{student.rollNumber}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={student.attendancePercentage} className="w-20" />
                        <span className="text-muted-foreground font-medium">{student.attendancePercentage}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleViewDetails(student)}>
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                                className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                onClick={() => handleDeleteStudent(student.studentId)}
                            >
                                Delete Student
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
             <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
              <Users className="w-16 h-16 text-muted-foreground/50" />
              <p>No students found for this batch.</p>
              <p className="text-sm text-muted-foreground/70">Students can join using the batch code from their dashboard.</p>
            </div>
          )}
        </CardContent>
      </Card>
      <ViewStudentDetailsDialog
        student={selectedStudent}
        open={isViewOpen}
        onOpenChange={setIsViewOpen}
      />
    </>
  );
}


function StudentStudentsPage() {
    const { toast } = useToast();
    const { user } = useUser();
    const [joinedBatches, setJoinedBatches] = useState<{id: number, name: string}[]>([]);
    const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
    const [students, setStudents] = useState<Student[]>([]);
    const [loadingBatches, setLoadingBatches] = useState(true);
    const [loadingStudents, setLoadingStudents] = useState(false);

    useEffect(() => {
        const loadJoinedBatches = async () => {
            if (!user) return;
            setLoadingBatches(true);
            const { data, error } = await supabase
                .from('student_batches')
                .select('batches(id, name)')
                .eq('student_id', user.id);
            
            if (error) {
                toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch your batches.' });
            } else {
                const batches = data.map(item => item.batches).filter(Boolean) as {id: number, name: string}[];
                setJoinedBatches(batches);
                if (batches.length > 0) {
                    setSelectedBatchId(batches[0].id.toString());
                }
            }
            setLoadingBatches(false);
        };
        loadJoinedBatches();
    }, [user, toast]);

    useEffect(() => {
        const getStudentsForBatch = async () => {
            if (!selectedBatchId) return;

            setLoadingStudents(true);
            try {
                const { data: studentBatches, error } = await supabase
                    .from('student_batches')
                    .select('profiles(*)')
                    .eq('batch_id', selectedBatchId);
                
                if (error) throw error;
                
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
            } catch (e) {
                console.error("Failed to load students", e);
                toast({
                    variant: "destructive",
                    title: "Error",
                    description: "Could not load student data for this batch.",
                });
                setStudents([]);
            } finally {
                setLoadingStudents(false);
            }
        };

        if (selectedBatchId) {
            getStudentsForBatch();
        } else {
            setStudents([]);
        }
    }, [selectedBatchId, toast]);

    if (loadingBatches) {
        return <div className="flex items-center justify-center h-full"><Loader className="animate-spin" /></div>;
    }

    if (joinedBatches.length === 0) {
        return (
            <div className="flex h-full items-center justify-center">
                <Card className="w-full max-w-md text-center">
                    <CardHeader>
                        <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                        <CardTitle>No Classes Joined</CardTitle>
                        <CardDescription>
                            You have not joined any classes yet. Please join a class from the dashboard to see your classmates.
                        </CardDescription>
                    </CardHeader>
                </Card>
            </div>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Class Roster</CardTitle>
                <CardDescription>View the list of students in your batches.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-2 max-w-sm">
                    <Label>Select a Batch</Label>
                    <Select value={selectedBatchId || ''} onValueChange={setSelectedBatchId}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a batch to view students" />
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
                {loadingStudents ? (
                    <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
                        <Loader className="w-16 h-16 text-muted-foreground/50 animate-spin" />
                        <p>Loading Students...</p>
                    </div>
                ) : students.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>Roll No.</TableHead>
                                <TableHead>Department</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {students.map((student) => (
                                <TableRow key={student.studentId}>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                <AvatarImage src={student.avatarUrl} />
                                                <AvatarFallback>{student.studentName.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div className="font-medium">{student.studentName}</div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">{student.rollNumber}</TableCell>
                                    <TableCell className="text-muted-foreground">{student.department}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                ) : (
                    <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
                        <Users className="w-16 h-16 text-muted-foreground/50" />
                        <p>No students found for this batch.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export default function StudentsPage() {
  const { user, loading } = useUser();

  if (loading) {
    return <div className="flex items-center justify-center h-full"><Loader className="animate-spin" /></div>;
  }

  if (!user) {
    return null; 
  }

  return (
    <>
        {user.role === 'teacher' ? <TeacherStudentsPage /> : <StudentStudentsPage />}
    </>
  );
}
