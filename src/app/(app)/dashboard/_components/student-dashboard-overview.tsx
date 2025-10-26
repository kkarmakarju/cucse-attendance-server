
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, AlertTriangle, Users } from 'lucide-react';
import type { Batch } from '@/lib/definitions';

type TodaysAttendanceRecord = {
  record: { status: 'present' | 'absent' };
  batch: Batch;
};

type JoinedBatchInfo = {
  batch: Batch;
  attendancePercentage: number | null;
};

interface StudentDashboardOverviewProps {
  joinedBatches: JoinedBatchInfo[];
  todaysAttendance: TodaysAttendanceRecord[];
}

export function StudentDashboardOverview({ joinedBatches, todaysAttendance }: StudentDashboardOverviewProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>My Classes</CardTitle>
          <CardDescription>A list of all your joined classes and your attendance status.</CardDescription>
        </CardHeader>
        <CardContent>
          {joinedBatches.length > 0 ? (
            <div className="space-y-4">
              {joinedBatches.map(batchInfo => (
                <div key={batchInfo.batch.id} className="w-full text-left p-4 rounded-md bg-muted">
                  <p className="font-medium">{batchInfo.batch.name}</p>
                  {batchInfo.attendancePercentage !== null && (
                    <div className={`flex items-center gap-2 mt-2 text-xs ${batchInfo.attendancePercentage < (batchInfo.batch.min_attendance_percentage || 75) ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {batchInfo.attendancePercentage < (batchInfo.batch.min_attendance_percentage || 75) && <AlertTriangle className="h-4 w-4" />}
                      <span>Overall attendance is {batchInfo.attendancePercentage}%.</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-10 flex flex-col items-center gap-4">
              <Users className="w-12 h-12 text-muted-foreground/50" />
              <p>You haven't joined any classes yet.</p>
              <p className="text-sm">Use the "Join a Class" feature to get started.</p>
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>My Attendance Today</CardTitle>
          <CardDescription>Your attendance records for all of your classes today.</CardDescription>
        </CardHeader>
        <CardContent>
          {todaysAttendance.length === 0 ? (
            <p className="text-center text-muted-foreground py-20">No attendance has been recorded for you today.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {todaysAttendance.map(({ record, batch }, index) => (
                  <TableRow key={`${batch.id}-${index}`}>
                    <TableCell className="font-medium">{batch.name}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={record.status === 'present' ? 'default' : 'destructive'} className="bg-opacity-20 border-opacity-50 text-foreground">
                        {record.status === 'present' ? <CheckCircle2 className="mr-2 text-green-500" /> : <XCircle className="mr-2 text-red-500" />}
                        {record.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
