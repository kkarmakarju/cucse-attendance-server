
'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Percent, FolderKanban } from 'lucide-react';
import { useBatch } from '@/context/batch-context';
import { supabase } from '@/lib/supabase/client';
import { useUser } from '@/context/user-context';
import { Skeleton } from '@/components/ui/skeleton';

export function TeacherDashboardStats() {
    const { user } = useUser();
    const { selectedBatch } = useBatch();
    const [stats, setStats] = useState({ studentCount: 0, attendanceRate: 0, batchCount: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchStats() {
            if (!user) return;
            setLoading(true);

            // Fetch total batch count for the teacher
            const { count: batchCount, error: batchError } = await supabase
                .from('batches')
                .select('*', { count: 'exact', head: true })
                .eq('teacher_id', user.id);

            if (batchError) console.error("Error fetching batch count:", batchError);

            // If no batch is selected, only show the total batch count
            if (!selectedBatch) {
                setStats({ studentCount: 0, attendanceRate: 0, batchCount: batchCount || 0 });
                setLoading(false);
                return;
            }

            // Fetch student count for the selected batch
            const { count: studentCount, error: studentError } = await supabase
                .from('student_batches')
                .select('*', { count: 'exact', head: true })
                .eq('batch_id', selectedBatch.id);

            if(studentError) console.error("Error fetching student count:", studentError);

            // Fetch attendance data for the selected batch to calculate rate
            const { data: attendanceData, error: attendanceError } = await supabase
                .from('attendance')
                .select('attendance_records')
                .eq('batch_id', selectedBatch.id);
            
            if(attendanceError) console.error("Error fetching attendance data:", attendanceError);

            let totalPresent = 0;
            let totalRecords = 0;
            if (attendanceData) {
                attendanceData.forEach(day => {
                    const records = day.attendance_records as { status: string }[] | null;
                    if (records) {
                        records.forEach(record => {
                            if (record.status === 'present') {
                                totalPresent++;
                            }
                            totalRecords++;
                        });
                    }
                });
            }
            
            const attendanceRate = totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;

            setStats({
                studentCount: studentCount || 0,
                attendanceRate: attendanceRate,
                batchCount: batchCount || 0,
            });

            setLoading(false);
        }

        fetchStats();
    }, [user, selectedBatch]);


    const statCards = [
        { title: selectedBatch ? 'Students in Batch' : 'Total Students', value: stats.studentCount, icon: Users, loading: loading },
        { title: 'Attendance Rate', value: `${stats.attendanceRate}%`, icon: Percent, loading: loading },
        { title: 'Total Batches', value: stats.batchCount, icon: FolderKanban, loading: loading },
    ];
    
    if (loading && !selectedBatch) {
      return (
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      );
    }
    
    if (!selectedBatch) return null;

    return (
        <div className="grid gap-4 md:grid-cols-3">
            {statCards.map((card, index) => (
                <Card key={index}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                        <card.icon className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        {card.loading ? (
                            <Skeleton className="h-8 w-1/2" />
                        ) : (
                            <div className="text-2xl font-bold">{card.value}</div>
                        )}
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
