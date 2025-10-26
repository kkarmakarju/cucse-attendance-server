

'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BarChart3, Bot, Check, ClipboardCheck, Copy, Edit, LayoutDashboard, LogOut, Menu, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Trash2, Users, BookOpenCheck, User, Folder, FolderPlus, FolderSymlink } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { Loader } from 'lucide-react';
import { debounce } from 'lodash';

import { Logo } from '@/components/logo';
import { UserNav } from '@/components/user-nav';
import { Button } from '@/components/ui/button';
import { AddBatchDialog } from './_components/add-batch-dialog';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { BatchProvider, useBatch } from '@/context/batch-context';
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent, SheetTrigger, SheetClose, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { ConfirmationDialog } from './_components/confirmation-dialog';
import { RenameBatchDialog } from './_components/rename-batch-dialog';
import { useUser } from '@/context/user-context';
import { supabase } from '@/lib/supabase/client';
import type { Batch } from '@/lib/definitions';


const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/attendance', icon: ClipboardCheck, label: 'Attendance' },
  { href: '/students', icon: Users, label: 'Students' },
  { href: '/reports', icon: BarChart3, label: 'Reports' },
  { href: '/lecture-topics', icon: BookOpenCheck, label: 'Lecture Topics' },
];

const studentNavItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/attendance', icon: ClipboardCheck, label: 'My Attendance' },
  { href: '/students', icon: Users, label: 'Students' },
  { href: '/lecture-topics', icon: BookOpenCheck, label: 'Lecture Topics' },
];

function TeacherBatchPanel({ isCollapsed, isMobile }: { isCollapsed: boolean, isMobile: boolean }) {
  const { selectedBatch, setSelectedBatch, batches, setBatches } = useBatch();
  const { toast } = useToast();
  const [isBatchSheetOpen, setIsBatchSheetOpen] = useState(false);
  const { user } = useUser();
  const [loading, setLoading] = useState(true);

  const [batchToDelete, setBatchToDelete] = useState<Batch | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  
  const [batchToRename, setBatchToRename] = useState<Batch | null>(null);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  

  const fetchBatches = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('batches')
      .select('*')
      .eq('teacher_id', user.id)
      .order('name', { ascending: true });

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error fetching batches',
        description: error.message,
      });
      setBatches([]);
    } else {
      const fetchedBatches = data || [];
      setBatches(fetchedBatches);
      
      const lastSelectedBatchId = localStorage.getItem('selectedBatchId');
      const foundBatch = fetchedBatches.find(b => b.id.toString() === lastSelectedBatchId);

      if (foundBatch) {
        setSelectedBatch(foundBatch);
      } else if (fetchedBatches.length > 0) {
        setSelectedBatch(fetchedBatches[0]);
      } else {
        setSelectedBatch(null);
      }
    }
    setLoading(false);
  }, [user, toast, setSelectedBatch, setBatches]);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  const handleAddBatch = async (batchName: string) => {
    if (!user) return;
    if (batches.some(b => b.name === batchName)) {
      toast({
        variant: 'destructive',
        title: 'Batch already exists',
        description: `A batch with the name "${batchName}" already exists.`,
      });
      return;
    }

    const { data, error } = await supabase
        .from('batches')
        .insert({ name: batchName, teacher_id: user.id })
        .select()
        .single();
    
    if (error) {
         toast({
            variant: 'destructive',
            title: 'Error adding batch',
            description: error.message,
        });
    } else if (data) {
        await fetchBatches();
        toast({
            title: 'Batch Added',
            description: `"${batchName}" has been added to your list.`,
        });
    }
  };
  
  const confirmDeleteBatch = (batch: Batch) => {
    setBatchToDelete(batch);
    setIsDeleteConfirmOpen(true);
  };

  const handleDeleteBatch = async () => {
    if (!batchToDelete) return;

    const { error } = await supabase.from('batches').delete().eq('id', batchToDelete.id);

    if (error) {
        toast({
            variant: 'destructive',
            title: 'Error deleting batch',
            description: error.message,
        });
    } else {
        await fetchBatches();
        toast({
            title: 'Batch Deleted',
            description: `"${batchToDelete.name}" has been removed.`,
        });
    }

    setBatchToDelete(null);
    setIsDeleteConfirmOpen(false);
  };

  const openRenameDialog = (batch: Batch) => {
    setBatchToRename(batch);
    setIsRenameDialogOpen(true);
  };

  const handleRenameBatch = async (newBatchName: string) => {
    if (!batchToRename) return;

    const { data, error } = await supabase
        .from('batches')
        .update({ name: newBatchName })
        .eq('id', batchToRename.id)
        .select()
        .single();

    if (error) {
         toast({
            variant: "destructive",
            title: "Error Renaming Batch",
            description: error.message,
        });
    } else if (data) {
       await fetchBatches();
       setSelectedBatch(data);
        toast({
            title: "Batch Renamed",
            description: `"${batchToRename.name}" was renamed to "${newBatchName}".`,
        });
    }
    
    setBatchToRename(null);
  };
  

  const BatchListContent = ({ inSheet }: { inSheet?: boolean }) => {
    const BatchButton = ({ batch }: { batch: Batch }) => {
        const button = (
            <Button
                variant={selectedBatch?.id === batch.id ? "secondary" : "ghost"}
                onClick={() => setSelectedBatch(batch)}
                className="w-full justify-start text-left h-auto py-2 px-3"
            >
                <Folder className="mr-2 h-4 w-4" />
                <span className="flex-1 truncate">{batch.name}</span>
            </Button>
        );

        if (inSheet) {
            return <SheetClose asChild>{button}</SheetClose>;
        }
        return button;
    };

    if (loading) {
      return (
        <div className="flex-1 p-2 space-y-1 overflow-auto flex items-center justify-center">
            <Loader className="animate-spin text-muted-foreground" />
        </div>
      )
    }

    return (
        <>
            <div className="flex-1 p-2 space-y-1 overflow-auto">
                {batches.map(batch => (
                    <div key={batch.id} className="group flex items-center justify-between rounded-md hover:bg-accent">
                        <BatchButton batch={batch} />
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 opacity-0 group-hover:opacity-100">
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => openRenameDialog(batch)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    <span>Rename</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                    className="text-destructive focus:text-destructive"
                                    onClick={() => confirmDeleteBatch(batch)}
                                >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    <span>Delete</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                ))}
            </div>
            <div className="p-2 border-t">
                 <AddBatchDialog onAddBatch={handleAddBatch} />
            </div>
        </>
    );
};


  if (isMobile) {
    return (
      <Sheet open={isBatchSheetOpen} onOpenChange={setIsBatchSheetOpen}>
        <SheetTrigger asChild>
            <Button variant="outline" className="w-full justify-start">
                <FolderSymlink className="mr-2" />
                Manage Batches
            </Button>
        </SheetTrigger>
        <SheetContent side="left" className="flex flex-col pt-16 p-0">
            <SheetHeader className="p-4 border-b text-left">
                <SheetTitle>My Batches</SheetTitle>
                <SheetDescription>Select a batch to manage</SheetDescription>
            </SheetHeader>
            <BatchListContent inSheet />
        </SheetContent>
      </Sheet>
    );
  }
  
  return (
    <>
      <div className={cn(
          "border-r bg-card flex flex-col fixed left-0 top-16 bottom-0 transition-all duration-300 ease-in-out z-40",
          isCollapsed ? "w-0 overflow-hidden" : "w-64"
        )}>
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold tracking-tight">My Batches</h2>
          <p className="text-sm text-muted-foreground">Select a batch to manage</p>
        </div>
        <BatchListContent />
      </div>
      <ConfirmationDialog
        open={isDeleteConfirmOpen}
        onOpenChange={setIsDeleteConfirmOpen}
        onConfirm={handleDeleteBatch}
        title="Are you sure?"
        description={`This will permanently delete the batch "${batchToDelete?.name}" and all its associated data. This action cannot be undone.`}
      />
       <RenameBatchDialog
        open={isRenameDialogOpen}
        onOpenChange={setIsRenameDialogOpen}
        currentBatchName={batchToRename?.name || ''}
        onRenameBatch={handleRenameBatch}
      />
    </>
  );
}


function AppLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useUser();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const isMobile = useIsMobile();
  const { setSelectedBatch } = useBatch();
  const { toast } = useToast();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);


  useEffect(() => {
    if (isMobile) {
      setIsSidebarCollapsed(true);
    } else {
      setIsSidebarCollapsed(false);
    }
  }, [isMobile]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      setSelectedBatch(null);
      router.replace('/login');
    } else {
      toast({ variant: 'destructive', title: 'Logout Failed', description: error.message });
    }
  };

  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };
  
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader className="h-12 w-12 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null; // The redirect effect will handle this.
  }

  const allNavItems = user?.role === 'teacher' ? navItems : studentNavItems;

  const NavigationLinks = ({ inSheet }: { inSheet?: boolean }) => (
    allNavItems.map((item) => {
      const link = (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            pathname.startsWith(item.href)
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            isMobile && "text-base"
          )}
        >
          <item.icon className="h-5 w-5" />
          <span>{item.label}</span>
        </Link>
      );
  
      if (inSheet) {
        return (
          <SheetClose asChild key={item.href}>
            {link}
          </SheetClose>
        );
      }
  
      return link;
    })
  );

  return (
    <div className="min-h-screen flex flex-col">
       <header className="flex h-16 items-center justify-between border-b bg-card px-4 sm:px-6 sticky top-0 z-50">
            <div className="flex items-center gap-4">
                <Logo />
                {user.role === 'teacher' && !isMobile && (
                  <Button variant="ghost" size="icon" onClick={toggleSidebar}>
                      {isSidebarCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
                  </Button>
                )}
                {!isMobile && (
                  <nav className="flex items-center gap-2">
                    <NavigationLinks />
                  </nav>
                )}
            </div>
            <div className="flex items-center gap-2">
              {user && <UserNav user={user} onLogout={handleLogout}/>}
              {isMobile && (
                 <Sheet>
                    <SheetTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <Menu className="h-6 w-6" />
                        <span className="sr-only">Open Menu</span>
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="pt-16 flex flex-col p-0">
                       <nav className="flex flex-col items-start gap-4 p-4">
                          <SheetClose asChild>
                            <Link href="/profile" className="flex items-center gap-2 rounded-md px-3 py-2 text-base font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground w-full">
                              <User className="h-5 w-5" />
                              <span>Profile</span>
                            </Link>
                          </SheetClose>
                         <NavigationLinks inSheet />
                       </nav>
                       {user.role === 'teacher' && (
                         <>
                            <div className='flex-1' />
                            <div className="border-t">
                              <TeacherBatchPanel isCollapsed={isSidebarCollapsed} isMobile={isMobile} />
                            </div>
                         </>
                       )}
                    </SheetContent>
                  </Sheet>
              )}
            </div>
        </header>

        <div className="flex flex-1">
          {user.role === 'teacher' && !isMobile && <TeacherBatchPanel isCollapsed={isSidebarCollapsed} isMobile={isMobile} />}
          <main className={cn(
              "flex-1 overflow-auto p-4 sm:p-6 bg-secondary/40 transition-all duration-300 ease-in-out",
              user.role === 'teacher' && !isMobile && !isSidebarCollapsed ? 'ml-64' : ''
          )}>
             {children}
          </main>
        </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <BatchProvider>
      <AppLayoutContent>{children}</AppLayoutContent>
    </BatchProvider>
  );
}
