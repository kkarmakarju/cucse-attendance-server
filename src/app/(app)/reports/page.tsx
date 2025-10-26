
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { summarizeAttendanceReport } from '@/ai/flows/summarize-attendance-report';
import { Bar, BarChart, CartesianGrid, XAxis, Pie, PieChart, Cell, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Loader, Wand2, GraduationCap, ChevronLeft, ChevronRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AttendanceRecord, Student } from '@/lib/definitions';
import { subWeeks, addWeeks, addDays, startOfWeek, format } from 'date-fns';
import { useBatch } from '@/context/batch-context';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { supabase } from '@/lib/supabase/client';


type AbsenteeDetails = {
    student: Student;
    absences: number;
}

type DailySummary = {
  date: string;
  present: number;
  absent: number;
};

export default function ReportsPage() {
  const { selectedBatch } = useBatch();
  const [summary, setSummary] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [weeklyData, setWeeklyData] = useState<DailySummary[]>([]);
  const [absenteeData, setAbsenteeData] = useState<AbsenteeDetails[]>([]);
  const [weekDuration, setWeekDuration] = useState<'5' | '6'>('6');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showAllAbsentees, setShowAllAbsentees] = useState(false);

  const { toast } = useToast();

  const { weekStart, endDate, numberOfDays, weekLabel } = useMemo(() => {
    const numDays = parseInt(weekDuration, 10);
    // Setting weekStartsOn: 1 makes Monday the first day of the week.
    const start = startOfWeek(currentDate, { weekStartsOn: 1 }); 
    const end = addDays(start, numDays - 1);
    const label = `${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`;
    
    return {
      weekStart: start,
      endDate: end,
      numberOfDays: numDays,
      weekLabel: label
    };
  }, [currentDate, weekDuration]);

  useEffect(() => {
    async function fetchWeeklyReports() {
        if (!selectedBatch) return;

        const startDateString = format(weekStart, 'yyyy-MM-dd');
        const endDateString = format(endDate, 'yyyy-MM-dd');
        
        const { data: attendanceData, error } = await supabase
            .from('attendance')
            .select('date, attendance_records')
            .eq('batch_id', selectedBatch.id)
            .gte('date', startDateString)
            .lte('date', endDateString);
        
        if (error) {
            toast({
                variant: 'destructive',
                title: 'Error fetching reports',
                description: error.message
            });
            return;
        }

        const allRecordsForWeek: AttendanceRecord[] = [];
        const dailySummaries: DailySummary[] = [];

        const dayLabels = weekDuration === '5' 
            ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
            : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        for (let i = 0; i < numberOfDays; i++) {
          const currentDay = addDays(weekStart, i);
          const dateString = format(currentDay, 'yyyy-MM-dd');
          const dayKey = dayLabels[i];

          const recordForDay = attendanceData?.find(d => d.date === dateString);
          
          let present = 0;
          let absent = 0;

          if (recordForDay && recordForDay.attendance_records) {
            const records = recordForDay.attendance_records as { status: 'present' | 'absent', student_id: string, student_name: string, student_avatar: string, roll_number: string }[];
            records.forEach(record => {
              if (record.status === 'present') {
                present++;
              } else {
                absent++;
              }
              allRecordsForWeek.push({
                student: {
                  studentId: record.student_id,
                  studentName: record.student_name,
                  avatarUrl: record.student_avatar,
                  rollNumber: record.roll_number
                },
                status: record.status,
              });
            });
          }
          dailySummaries.push({ date: dayKey, present, absent });
        }
        
        setWeeklyData(dailySummaries);

        const absenteeCounts: {[key: string]: AbsenteeDetails} = {};
        allRecordsForWeek.filter(r => r.status === 'absent').forEach(record => {
            if (absenteeCounts[record.student.studentId]) {
                absenteeCounts[record.student.studentId].absences++;
            } else {
                absenteeCounts[record.student.studentId] = {
                    student: record.student,
                    absences: 1,
                };
            }
        });

        const sortedAbsentees = Object.values(absenteeCounts)
            .sort((a, b) => b.absences - a.absences);

        setAbsenteeData(sortedAbsentees);
        setShowAllAbsentees(false);
    }

    if (selectedBatch) {
      fetchWeeklyReports();
    } else {
        setWeeklyData([]);
        setAbsenteeData([]);
        setSummary('');
    }
  }, [selectedBatch, weekStart, endDate, numberOfDays, toast, weekDuration]);


  const handleGenerateSummary = async () => {
    if (!selectedBatch || weeklyData.every(d => d.present === 0 && d.absent === 0)) {
      toast({
          variant: "destructive",
          title: "Not enough data",
          description: "There is not enough attendance data for this batch to generate a summary.",
      });
      return;
    }

    setIsLoading(true);
    setSummary('');
    try {
      const report = await summarizeAttendanceReport({
        attendanceRecords: JSON.stringify(weeklyData),
      });
      setSummary(report.summary);
    } catch (error) {
      console.error(error);
      toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to generate AI summary. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const displayData = useMemo(() => {
    const totalPresent = weeklyData.reduce((sum, day) => sum + day.present, 0);
    const totalAbsent = weeklyData.reduce((sum, day) => sum + day.absent, 0);

    if (totalPresent + totalAbsent > 0) {
      return [
        { status: 'Present', value: totalPresent, fill: 'hsl(var(--primary))' },
        { status: 'Absent', value: totalAbsent, fill: 'hsl(var(--destructive))' },
      ];
    }
    return [];
  }, [weeklyData]);

  const changeWeek = (direction: 'prev' | 'next') => {
    setCurrentDate(prevDate => direction === 'prev' ? subWeeks(prevDate, 1) : addWeeks(prevDate, 1));
  };
  
   if (!selectedBatch) {
    return (
        <div className="flex h-full items-center justify-center">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground" />
                    <CardTitle>Select a Batch</CardTitle>
                    <CardDescription>Please select a batch from the side panel to view reports.</CardDescription>
                </CardHeader>
            </Card>
        </div>
    );
  }

  const displayedAbsentees = showAllAbsentees ? absenteeData : absenteeData.slice(0, 5);

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>AI Attendance Summary for {selectedBatch?.name}</CardTitle>
          <CardDescription>
            Generate an AI-powered summary to identify key attendance trends from the week's data.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleGenerateSummary} disabled={isLoading}>
            {isLoading ? (
                <>
                    <Loader className="mr-2 animate-spin" />
                    Generating...
                </>
            ) : (
                <>
                    <Wand2 className="mr-2" />
                    Generate Summary
                </>
            )}
          </Button>
          {summary && (
            <div className="mt-4 rounded-lg border bg-muted/50 p-4 text-sm">
              <p>{summary}</p>
            </div>
          )}
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
             <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <CardTitle>Weekly Attendance Rate</CardTitle>
                <CardDescription>Present vs. Absent students throughout the week.</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" onClick={() => changeWeek('prev')}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm font-medium text-center w-40">{weekLabel}</span>
                   <Button variant="outline" size="icon" onClick={() => changeWeek('next')}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Select
                    value={weekDuration}
                    onValueChange={(value: '5' | '6') => setWeekDuration(value)}
                  >
                    <SelectTrigger className="w-auto sm:w-[140px]">
                      <SelectValue placeholder="Select week duration" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 Day Week</SelectItem>
                      <SelectItem value="6">6 Day Week</SelectItem>
                    </SelectContent>
                  </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{}} className="h-64 w-full">
              <BarChart data={weeklyData} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickLine={false} tickMargin={10} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="present" fill="hsl(var(--primary))" radius={4} />
                <Bar dataKey="absent" fill="hsl(var(--destructive))" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Overall Weekly Attendance</CardTitle>
            <CardDescription>
              A snapshot of the overall attendance for the week.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
             <ChartContainer config={{}} className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <ChartTooltip content={<ChartTooltipContent hideLabel formatter={(value, name, props) => `${props.payload.status}: ${value}`} />} />
                        <Pie data={displayData} dataKey="value" nameKey="status" innerRadius={50} outerRadius={80} paddingAngle={5}>
                             {displayData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
             </ChartContainer>
          </CardContent>
        </Card>
      </div>
      <Card>
          <CardHeader>
            <CardTitle>Most Frequent Absences</CardTitle>
            <CardDescription>Students with the highest number of absences this period.</CardDescription>
          </CardHeader>
          <CardContent>
            {absenteeData.length > 0 ? (
                 <div className="space-y-4">
                    {displayedAbsentees.map(({ student, absences }) => (
                        <div key={student.studentId} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50">
                            <div className="flex items-center gap-4">
                                <Avatar>
                                    <AvatarImage src={student.avatarUrl} />
                                    <AvatarFallback>{student.studentName ? student.studentName.charAt(0) : ''}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-medium">{student.studentName}</p>
                                    <p className="text-sm text-muted-foreground">{student.department}</p>
                                </div>
                            </div>
                             <Badge variant="destructive" className="text-sm">
                                {absences} {absences === 1 ? 'Absence' : 'Absences'}
                            </Badge>
                        </div>
                    ))}
                    {absenteeData.length > 5 && (
                      <div className="flex justify-center pt-4">
                        <Button
                          variant="ghost"
                          onClick={() => setShowAllAbsentees(!showAllAbsentees)}
                        >
                          {showAllAbsentees ? 'Show less' : 'Show more'}
                        </Button>
                      </div>
                    )}
                 </div>
            ) : (
                <p className="text-center text-muted-foreground py-12">No frequent absences to report for this period.</p>
            )}
          </CardContent>
        </Card>
    </div>
  );
}

    
    