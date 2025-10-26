"use client";

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader, Camera } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useRouter } from 'next/navigation';

const profileFormSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  email: z.string().email(),
  department: z.string().optional(),
  rollNumber: z.string().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
  confirmNewPassword: z.string().optional(),
}).refine(data => {
    if (data.newPassword && !data.currentPassword) {
        return false;
    }
    return true;
}, {
    message: "Current password is required to set a new password.",
    path: ["currentPassword"],
}).refine(data => {
    if (data.newPassword && data.newPassword.length < 8) {
        return false;
    }
    return true;
}, {
    message: "New password must be at least 8 characters.",
    path: ["newPassword"],
}).refine(data => {
    if (data.newPassword !== data.confirmNewPassword) {
        return false;
    }
    return true;
}, {
    message: "New passwords do not match.",
    path: ["confirmNewPassword"],
});


type User = {
    name: string;
    email: string;
    role: 'teacher' | 'student';
    department?: string;
    password?: string;
    rollNumber?: string;
    avatarUrl?: string;
}

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: '',
      email: '',
      department: '',
      rollNumber: '',
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    }
  });


  useEffect(() => {
    const storedUser = localStorage.getItem('loggedInUser');
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      form.reset({
          name: userData.name || '',
          email: userData.email || '',
          department: userData.department || '',
          rollNumber: userData.rollNumber || '',
          currentPassword: '',
          newPassword: '',
          confirmNewPassword: '',
      })
    } else {
        router.replace('/login');
    }
    setLoading(false);
  }, [form, router]);
  
  const handleUserUpdate = (updatedUser: any) => {
    setUser(updatedUser);
    localStorage.setItem('loggedInUser', JSON.stringify(updatedUser));
  }

  const getInitials = (name: string) => {
    if (!name) return '';
    const names = name.split(' ');
    if (names.length > 1) {
      return `${names[0][0]}${names[names.length - 1][0]}`;
    }
    return name.charAt(0);
  }
  
  const getAvatar = () => {
    if (!user) return '';
    if (user.role === 'teacher') {
        return PlaceHolderImages.find(p => p.id === 'teacher-avatar-1')?.imageUrl ?? '';
    }
    return user.avatarUrl || PlaceHolderImages.find(p => p.id === 'student-avatar-1')?.imageUrl;
  }
  const finalAvatar = getAvatar();

  function onSubmit(values: z.infer<typeof profileFormSchema>) {
    if (!user) return;

    let allUsers = JSON.parse(localStorage.getItem('users') || '[]');
    const currentUserIndex = allUsers.findIndex((u: any) => u.email === user.email);

    if (currentUserIndex === -1) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not find user to update.' });
        return;
    }
    
    const currentUserData = allUsers[currentUserIndex];

    if (values.newPassword) {
        if(values.currentPassword !== currentUserData.password) {
            form.setError('currentPassword', { type: 'manual', message: 'Incorrect current password.' });
            return;
        }
        currentUserData.password = values.newPassword;
    }

    currentUserData.name = values.name;
    if (user.role === 'teacher') {
      currentUserData.department = values.department;
    }
     if (user.role === 'student') {
      currentUserData.department = values.department;
      currentUserData.rollNumber = values.rollNumber;
    }
    
    allUsers[currentUserIndex] = currentUserData;
    localStorage.setItem('users', JSON.stringify(allUsers));
    
    handleUserUpdate(currentUserData);

    toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated.",
    });

    form.reset({
        ...form.getValues(),
        name: currentUserData.name,
        department: currentUserData.department,
        rollNumber: currentUserData.rollNumber,
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
    })
  }

  if (loading) {
    return <div className="flex items-center justify-center h-full"><Loader className="animate-spin" /></div>;
  }

  if (!user) {
    return <div className="text-center text-muted-foreground py-12">No user data found.</div>;
  }
  
  return (
    <div className="container mx-auto">
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                <Card className="max-w-2xl mx-auto">
                    <CardHeader>
                    <CardTitle>My Profile</CardTitle>
                    <CardDescription>Update your personal information and password.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                        <div className="flex items-center gap-6">
                            <Avatar className="h-24 w-24 relative group">
                                <AvatarImage src={finalAvatar || undefined} alt="User Avatar" />
                                <AvatarFallback className="text-3xl">{getInitials(user.name)}</AvatarFallback>
                            </Avatar>
                            <div className="grid gap-1">
                                <h2 className="text-2xl font-bold">{user.name}</h2>
                                <p className="text-muted-foreground">{user.email}</p>
                                {user.role === 'teacher' && <p className="text-muted-foreground">{user.department}</p>}
                                {user.role === 'student' && (
                                    <>
                                        <p className="text-muted-foreground">{user.department}</p>
                                        <p className="text-muted-foreground">Roll No: {user.rollNumber}</p>
                                    </>
                                )}
                            </div>
                        </div>
                        
                        <div className="grid gap-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Full Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Your full name" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Email</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Your email" {...field} readOnly disabled />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             {user.role === 'teacher' && (
                              <FormField
                                control={form.control}
                                name="department"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Department</FormLabel>
                                    <FormControl>
                                      <Input placeholder="Your department" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            )}
                            {user.role === 'student' && (
                              <>
                                <FormField
                                  control={form.control}
                                  name="department"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Department</FormLabel>
                                      <FormControl>
                                        <Input placeholder="Your department" {...field} />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="rollNumber"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Roll Number</FormLabel>
                                      <FormControl>
                                        <Input placeholder="Your roll number" {...field} />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              </>
                            )}
                        </div>
                        
                        <div className="space-y-4">
                            <h3 className="text-lg font-medium">Change Password</h3>
                             <FormField
                                control={form.control}
                                name="currentPassword"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Current Password</FormLabel>
                                    <FormControl>
                                        <Input type="password" placeholder="Enter your current password" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="newPassword"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>New Password</FormLabel>
                                    <FormControl>
                                        <Input type="password" placeholder="Enter your new password" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="confirmNewPassword"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Confirm New Password</FormLabel>
                                    <FormControl>
                                        <Input type="password" placeholder="Confirm your new password" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                    </CardContent>
                    <CardFooter>
                        <Button type="submit" disabled={form.formState.isSubmitting}>
                            {form.formState.isSubmitting && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                            Save Changes
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </Form>
    </div>
  );
}
