
"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { AttendanceRecord, DailyAttendance, Student } from "@/lib/definitions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useBatch } from "@/context/batch-context"
import { useEffect, useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, XCircle } from "lucide-react"

interface ViewStudentDetailsDialogProps {
  student: Student | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ViewStudentDetailsDialog({ student, open, onOpenChange }: ViewStudentDetailsDialogProps) {
  const { selectedBatch } = useBatch();
  const [attendancePercentage, setAttendancePercentage] = useState(0);
  const [attendanceHistory, setAttendanceHistory] = useState<{date: string, status: string}[]>([]);

  useEffect(() => {
    if (student && selectedBatch && open) {
      let presentCount = 0;
      let absentCount = 0;
      const history: {date: string, status: string}[] = [];

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(`attendance-${selectedBatch}-`)) {
          const date = key.replace(`attendance-${selectedBatch}-`, '');
          const dailyAttendance: DailyAttendance = JSON.parse(localStorage.getItem(key) || '{}');
          if (dailyAttendance.records) {
            const studentRecord = dailyAttendance.records.find(r => r.student.studentId === student.studentId);
            if (studentRecord) {
              if (studentRecord.status === 'present') {
                presentCount++;
              } else {
                absentCount++;
              }
              history.push({ date, status: studentRecord.status });
            }
          }
        }
      }

      const total = presentCount + absentCount;
      setAttendancePercentage(total > 0 ? Math.round((presentCount / total) * 100) : 0);
      setAttendanceHistory(history.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    }
  }, [student, selectedBatch, open]);


  if (!student) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Student Details</DialogTitle>
          <DialogDescription>
            Detailed information and attendance history for {student.studentName}.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={student.avatarUrl} />
              <AvatarFallback>{student.studentName.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="grid gap-1">
              <div className="text-xl font-semibold">{student.studentName}</div>
              <div className="text-sm text-muted-foreground">{student.department}</div>
              {student.rollNumber && <div className="text-sm text-muted-foreground">Roll No: {student.rollNumber}</div>}
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="studentId" className="text-muted-foreground">Student ID</Label>
            <p id="studentId" className="font-mono text-sm">{student.studentId}</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="attendance" className="text-muted-foreground">Overall Attendance Percentage</Label>
            <div className="flex items-center gap-2">
              <Progress value={attendancePercentage} className="w-full" />
              <span className="font-mono text-sm text-muted-foreground">{attendancePercentage}%</span>
            </div>
          </div>
          <div className="grid gap-2">
            <Label className="text-muted-foreground">Attendance History</Label>
            <div className="max-h-60 overflow-y-auto rounded-md border">
              {attendanceHistory.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendanceHistory.map(({date, status}) => (
                      <TableRow key={date}>
                        <TableCell>{new Date(date).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                           <Badge
                              variant={
                                status === 'present' ? 'default' : 'destructive'
                              }
                              className="bg-opacity-20 border-opacity-50 text-foreground"
                            >
                              {status === 'present' ? (
                                <CheckCircle2 className="mr-2 text-green-500" />
                              ) : (
                                <XCircle className="mr-2 text-red-500" />
                              )}
                              {status === 'present' ? 'Present' : 'Absent'}
                            </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="p-4 text-center text-sm text-muted-foreground">No attendance history found.</p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
