-- 1. Drop existing policies on the 'batches' table to start clean.
DROP POLICY IF EXISTS "Allow all access to authenticated users" ON public.batches;
DROP POLICY IF EXISTS "Allow teacher to insert" ON public.batches;
DROP POLICY IF EXISTS "Allow owner to update and delete" ON public.batches;
DROP POLICY IF EXISTS "Allow all authenticated to select" ON public.batches;
DROP POLICY IF EXISTS "Enable insert for teachers only" ON public.batches;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.batches;
DROP POLICY IF EXISTS "Teachers can manage their own batches" ON public.batches;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.batches;
DROP POLICY IF EXISTS "Allow batch management for owners" ON public.batches;
DROP POLICY IF EXISTS "Allow batch select for all authenticated" ON public.batches;
DROP POLICY IF EXISTS "Allow batch insert for teachers" ON public.batches;


-- 2. Enable Row Level Security on the 'batches' table.
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;

-- 3. Policy: Allow teachers to INSERT new batches.
-- This policy checks the metadata of the user trying to perform the action.
-- If their role is 'teacher', the insert is allowed.
CREATE POLICY "Allow batch insert for teachers"
ON public.batches
FOR INSERT
TO authenticated
WITH CHECK ((auth.jwt() ->> 'user_metadata')::jsonb ->> 'role' = 'teacher');

-- 4. Policy: Allow any authenticated user to SELECT batches.
-- This is necessary for both teachers to see their batches and for students
-- to be able to search for and join a batch using its code.
CREATE POLICY "Allow batch select for all authenticated"
ON public.batches
FOR SELECT
TO authenticated
USING (true);

-- 5. Policy: Allow teachers to UPDATE and DELETE only their own batches.
-- This policy checks that the user's ID matches the 'teacher_id' on the row
-- they are trying to modify or delete.
CREATE POLICY "Allow batch management for owners"
ON public.batches
FOR (UPDATE, DELETE)
TO authenticated
USING (auth.uid() = teacher_id)
WITH CHECK (auth.uid() = teacher_id);
