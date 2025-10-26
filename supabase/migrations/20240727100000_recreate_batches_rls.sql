-- First, drop all existing policies on the batches table to ensure a clean slate.
DROP POLICY IF EXISTS "Allow all authenticated users to read batches" ON public.batches;
DROP POLICY IF EXISTS "Allow teachers to insert their own batches" ON public.batches;
DROP POLICY IF EXISTS "Allow teachers to update their own batches" ON public.batches;
DROP POLICY IF EXISTS "Allow teachers to delete their own batches" ON public.batches;

-- Enable RLS on the table if it's not already.
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;

-- 1. INSERT Policy: Allow teachers to create new batches.
-- The check ensures that the person performing the action has the role of 'teacher'.
CREATE POLICY "Allow teachers to insert batches"
ON public.batches FOR INSERT
TO authenticated
WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher');

-- 2. SELECT Policy: Allow any authenticated user to see all batches.
-- This is necessary so that students can query for batches using a code to join them.
CREATE POLICY "Allow authenticated users to read batches"
ON public.batches FOR SELECT
TO authenticated
USING (true);

-- 3. UPDATE Policy: Allow teachers to update only their own batches.
-- The `using` clause specifies which rows can be updated (their own).
-- The `with check` clause is the same to prevent them from reassigning the batch to another teacher.
CREATE POLICY "Allow teachers to update their own batches"
ON public.batches FOR UPDATE
TO authenticated
USING (auth.uid() = teacher_id)
WITH CHECK (auth.uid() = teacher_id);

-- 4. DELETE Policy: Allow teachers to delete only their own batches.
CREATE POLICY "Allow teachers to delete their own batches"
ON public.batches FOR DELETE
TO authenticated
USING (auth.uid() = teacher_id);
