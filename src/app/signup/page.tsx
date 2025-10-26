'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Bot, Loader } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function SignupPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [teacherDepartment, setTeacherDepartment] = useState('');

  const [studentName, setStudentName] = useState('');
  const [studentRoll, setStudentRoll] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentDepartment, setStudentDepartment] = useState('');

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  };

  
  const handleSignup = async (role: 'student' | 'teacher') => {
    let email, password, name, department, rollNumber;
    let metadata;

    if (role === 'teacher') {
      email = teacherEmail;
      password = teacherPassword;
      name = teacherName;
      department = teacherDepartment;
      metadata = {
        full_name: name,
        department,
        role,
        avatar_url: PlaceHolderImages.find(p => p.id === 'teacher-avatar-1')?.imageUrl
      }
    } else {
      email = studentEmail;
      password = studentPassword;
      name = studentName;
      department = studentDepartment;
      rollNumber = studentRoll;
      metadata = {
        full_name: name,
        department,
        roll_number: rollNumber,
        role,
        avatar_url: PlaceHolderImages.find(p => p.id === `student-avatar-${(Math.floor(Math.random() * 10) + 1)}`)?.imageUrl,
      }
    }

    if (!validateEmail(email)) {
        toast({ variant: "destructive", title: "Invalid Email", description: "Please enter a valid email address." });
        return;
    }
    if (password.length < 8) {
        toast({ variant: "destructive", title: "Password Too Short", description: "Password must be at least 8 characters long." });
        return;
    }
     if (!name) {
        toast({ variant: "destructive", title: "Name is required" });
        return;
    }

    setLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
      },
    });

    if (signUpError) {
      toast({ variant: "destructive", title: "Signup Failed", description: signUpError.message });
    } else if (data.user) {
        toast({
            title: "Signup Successful",
            description: "Please check your email to verify your account. You can log in after verification.",
        });
        router.push('/login');
    } else {
      toast({ variant: "destructive", title: "Signup Failed", description: "An unknown error occurred during signup." });
    }
    
    setLoading(false);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-secondary/40">
      <div className="w-full max-w-md p-4">
        <div className="flex justify-center items-center gap-3 mb-6">
             <div className="p-3 bg-primary rounded-lg">
                <Bot className="h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Create Account</h1>
        </div>
        <Tabs defaultValue="teacher" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="teacher">Teacher</TabsTrigger>
            <TabsTrigger value="student">Student</TabsTrigger>
          </TabsList>
          <TabsContent value="teacher">
            <Card>
              <CardHeader>
                <CardTitle>Teacher Signup</CardTitle>
                <CardDescription>Create your teacher account.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="teacher-name">Full Name</Label>
                  <Input id="teacher-name" required onChange={(e) => setTeacherName(e.target.value)} disabled={loading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="teacher-email">Email</Label>
                  <Input id="teacher-email" type="email" required onChange={(e) => setTeacherEmail(e.target.value)} disabled={loading} />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="teacher-department">Department</Label>
                  <Input id="teacher-department" required onChange={(e) => setTeacherDepartment(e.target.value)} disabled={loading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="teacher-password">Password</Label>
                  <Input id="teacher-password" type="password" required onChange={(e) => setTeacherPassword(e.target.value)} disabled={loading}/>
                </div>
                <Button onClick={() => handleSignup('teacher')} className="w-full" disabled={loading}>
                   {loading && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                  Create Account
                </Button>
                <div className="mt-4 text-center text-sm">
                  Already have an account?{' '}
                  <Link href="/login" className="underline">
                    Log in
                  </Link>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="student">
            <Card>
              <CardHeader>
                <CardTitle>Student Signup</CardTitle>
                <CardDescription>Create your student account.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                 <div className="space-y-2">
                  <Label htmlFor="student-name">Full Name</Label>
                  <Input id="student-name" required onChange={(e) => setStudentName(e.target.value)} disabled={loading} />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="student-roll">Roll Number</Label>
                  <Input id="student-roll" required onChange={(e) => setStudentRoll(e.target.value)} disabled={loading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-email">Email</Label>
                  <Input id="student-email" type="email" required onChange={(e) => setStudentEmail(e.target.value)} disabled={loading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-department">Department</Label>
                  <Input id="student-department" required onChange={(e) => setStudentDepartment(e.target.value)} disabled={loading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-password">Password</Label>
                  <Input id="student-password" type="password" required onChange={(e) => setStudentPassword(e.target.value)} disabled={loading} />
                </div>
                <Button onClick={() => handleSignup('student')} className="w-full" disabled={loading}>
                   {loading && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                  Create Account
                </Button>
                 <div className="mt-4 text-center text-sm">
                  Already have an account?{' '}
                  <Link href="/login" className="underline">
                    Log in
                  </Link>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
