

export type Student = {
  studentId: string;
  studentName: string;
  avatarUrl?: string;
  department?: string;
  rollNumber?: string;
};

export type AttendanceStatus = 'present' | 'absent';

export type AttendanceRecord = {
  student: Student;
  status: AttendanceStatus;
  attendancePercentage?: number;
  attendedClasses?: number;
  totalClasses?: number;
};

export type DailyAttendance = {
    records: AttendanceRecord[];
    topicId?: string;
}

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          updated_at: string | null
          full_name: string | null
          avatar_url: string | null
          department: string | null,
          role: "teacher" | "student" | null,
          email: string | null,
          roll_number: string | null,
        }
        Insert: {
          id: string
          updated_at?: string | null
          full_name?: string | null
          avatar_url?: string | null
          department?: string | null,
          role?: "teacher" | "student" | null,
          email?: string | null,
          roll_number?: string | null,
        }
        Update: {
          id?: string
          updated_at?: string | null
          full_name?: string | null
          avatar_url?: string | null
          department?: string | null,
          role?: "teacher" | "student" | null,
          email?: string | null,
          roll_number?: string | null,
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      batches: {
        Row: {
          id: number;
          created_at: string;
          name: string;
          teacher_id: string;
          code: string | null;
          min_attendance_percentage: number;
        };
        Insert: {
          id?: number;
          created_at?: string;
          name: string;
          teacher_id: string;
          code?: string | null;
          min_attendance_percentage?: number;
        };
        Update: {
          id?: number;
          created_at?: string;
          name?: string;
          teacher_id?: string;
          code?: string | null;
          min_attendance_percentage?: number;
        };
        Relationships: [
           {
            foreignKeyName: "batches_teacher_id_fkey"
            columns: ["teacher_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      },
      student_batches: {
        Row: {
          student_id: string,
          batch_id: number,
          joined_at: string,
        },
        Insert: {
          student_id: string,
          batch_id: number,
          joined_at?: string,
        },
        Update: {
          student_id?: string,
          batch_id?: number,
          joined_at?: string,
        },
        Relationships: [
           {
            foreignKeyName: "student_batches_student_id_fkey"
            columns: ["student_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
           {
            foreignKeyName: "student_batches_batch_id_fkey"
            columns: ["batch_id"]
            referencedRelation: "batches"
            referencedColumns: ["id"]
          }
        ]
      },
      attendance: {
        Row: {
            id: number,
            date: string,
            batch_id: number,
            attendance_records: Json | null,
            topic_id: string | null,
        },
         Insert: {
            id?: number,
            date: string,
            batch_id: number,
            attendance_records?: Json | null,
            topic_id?: string | null,
        },
         Update: {
            id?: number,
            date?: string,
            batch_id?: number,
            attendance_records?: Json | null,
            topic_id?: string | null,
        }
        Relationships: [
           {
            foreignKeyName: "attendance_batch_id_fkey"
            columns: ["batch_id"]
            referencedRelation: "batches"
            referencedColumns: ["id"]
          }
        ]
      },
      topics: {
         Row: {
            id: number;
            batch_id: number;
            main_topics: Json | null;
         };
         Insert: {
            id?: number;
            batch_id: number;
            main_topics?: Json | null;
         };
         Update: {
            id?: number;
            batch_id?: number;
            main_topics?: Json | null;
         };
         Relationships: [
           {
            foreignKeyName: "topics_batch_id_fkey"
            columns: ["batch_id"]
            referencedRelation: "batches"
            referencedColumns: ["id"]
          }
        ]
      },
       teaching_plans: {
        Row: {
          id: number;
          batch_id: number;
          type: 'ai' | 'manual';
          weekly_plans: Json | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          batch_id: number;
          type: 'ai' | 'manual';
          weekly_plans?: Json | null;
        };
        Update: {
          id?: number;
          batch_id?: number;
          type?: 'ai' | 'manual';
          weekly_plans?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "teaching_plans_batch_id_fkey"
            columns: ["batch_id"]
            referencedRelation: "batches"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}


export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Batch = Database['public']['Tables']['batches']['Row'];
export type StudentBatch = {
    student_id: string;
    batch_id: number;
    joined_at: string;
    batches: Batch;
};
