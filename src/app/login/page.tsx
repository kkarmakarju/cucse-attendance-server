'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Bot, Loader, Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useUser } from '@/context/user-context';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { jwtDecode } from 'jwt-decode';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const { user, loading: userLoading } = useUser();
  
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [showTeacherPassword, setShowTeacherPassword] = useState(false);

  const [studentEmail, setStudentEmail] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [showStudentPassword, setShowStudentPassword] = useState(false);

  useEffect(() => {
    // If a user is already logged in, redirect them to the dashboard.
    if (!userLoading && user) {
      router.replace('/dashboard');
    }
  }, [user, userLoading, router]);

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  };

  const handleLogin = async (role: 'teacher' | 'student') => {
    const email = role === 'teacher' ? teacherEmail : studentEmail;
    const password = role === 'teacher' ? teacherPassword : studentPassword;

    if (!validateEmail(email)) {
        toast({
            variant: "destructive",
            title: "Invalid Email",
            description: "Please enter a valid email address.",
        });
        return;
    }
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error || !data.session) {
      setLoading(false);
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: error?.message || "An unexpected error occurred.",
      });
      return;
    }

    // Decode the token to check the role without an extra DB call
    try {
        const decodedToken: { user_metadata: { role: string } } = jwtDecode(data.session.access_token);
        const userRole = decodedToken.user_metadata.role;

        if (userRole !== role) {
            await supabase.auth.signOut(); // Log the user out immediately
            setLoading(false);
            toast({
                variant: "destructive",
                title: "Role Mismatch",
                description: `You have tried to log in as a ${role}, but your account is registered as a ${userRole}.`,
            });
            return;
        }

        toast({
            title: "Login Successful",
            description: `Welcome back! Redirecting you to the dashboard...`,
        });
        router.push('/dashboard');
        router.refresh(); // Force a refresh to ensure layout and context update

    } catch (decodeError) {
        await supabase.auth.signOut();
        setLoading(false);
        toast({
            variant: "destructive",
            title: "Login Error",
            description: "Could not verify user role. Please try again.",
        });
    }
  };
  
  // Don't render the login form if we are still checking for a user or if a user exists.
  // This prevents a flash of the login page for already authenticated users.
  if (userLoading || user) {
     return <div className="flex h-screen items-center justify-center"><Loader className="h-12 w-12 animate-spin" /></div>;
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-secondary/40">
      <div className="w-full max-w-md p-4">
        <div className="flex justify-center items-center gap-3 mb-6">
            <div className="p-3 bg-primary rounded-lg">
                <Bot className="h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Smart Attendance</h1>
        </div>
        <Tabs defaultValue="teacher" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="teacher">Teacher</TabsTrigger>
                <TabsTrigger value="student">Student</TabsTrigger>
            </TabsList>
            <TabsContent value="teacher">
                <Card>
                  <CardHeader>
                    <CardTitle>Teacher Login</CardTitle>
                    <CardDescription>Enter your credentials to access your dashboard.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="teacher-email">Email</Label>
                      <Input id="teacher-email" type="email" placeholder="m@example.com" required onChange={(e) => setTeacherEmail(e.target.value)} disabled={loading} />
                    </div>
                    <div className="space-y-2 relative">
                      <Label htmlFor="teacher-password">Password</Label>
                      <Input id="teacher-password" type={showTeacherPassword ? 'text' : 'password'} required onChange={(e) => setTeacherPassword(e.target.value)} disabled={loading} />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-7 h-7 w-7"
                        onClick={() => setShowTeacherPassword(!showTeacherPassword)}
                      >
                        {showTeacherPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    <Button onClick={() => handleLogin('teacher')} className="w-full" disabled={loading}>
                      {loading && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                      Login as Teacher
                    </Button>
                  </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="student">
                <Card>
                  <CardHeader>
                    <CardTitle>Student Login</CardTitle>
                    <CardDescription>Enter your credentials to access your dashboard.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="student-email">Email</Label>
                      <Input id="student-email" type="email" placeholder="m@example.com" required onChange={(e) => setStudentEmail(e.target.value)} disabled={loading} />
                    </div>
                    <div className="space-y-2 relative">
                      <Label htmlFor="student-password">Password</Label>
                      <Input id="student-password" type={showStudentPassword ? 'text' : 'password'} required onChange={(e) => setStudentPassword(e.target.value)} disabled={loading} />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-7 h-7 w-7"
                        onClick={() => setShowStudentPassword(!showStudentPassword)}
                      >
                        {showStudentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    <Button onClick={() => handleLogin('student')} className="w-full" disabled={loading}>
                      {loading && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                      Login as Student
                    </Button>
                  </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
        <div className="mt-4 text-center text-sm">
          Don't have an account?{' '}
          <Link href="/signup" className="underline">
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
