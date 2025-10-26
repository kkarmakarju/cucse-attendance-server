-- Enable RLS for the batches table
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist, to ensure a clean slate
DROP POLICY IF EXISTS "Allow teachers to insert their own batches" ON public.batches;
DROP POLICY IF EXISTS "Allow teachers to view their own batches" ON public.batches;
DROP POLICY IF EXISTS "Allow teachers to update their own batches" ON public.batches;
DROP POLICY IF EXISTS "Allow teachers to delete their own batches" ON public.batches;
DROP POLICY IF EXISTS "Allow authenticated users to view all batches" ON public.batches;


-- Policy: Allow teachers to create new batches
CREATE POLICY "Allow teachers to insert their own batches"
ON public.batches
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = teacher_id AND
  (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'teacher'
);

-- Policy: Allow teachers to view the batches they created
CREATE POLICY "Allow teachers to view their own batches"
ON public.batches
FOR SELECT
USING (
  auth.uid() = teacher_id AND
  (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'teacher'
);

-- Policy: Allow teachers to update their own batches
CREATE POLICY "Allow teachers to update their own batches"
ON public.batches
FOR UPDATE
USING (
  auth.uid() = teacher_id AND
  (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'teacher'
)
WITH CHECK (
  auth.uid() = teacher_id
);

-- Policy: Allow teachers to delete their own batches
CREATE POLICY "Allow teachers to delete their own batches"
ON public.batches
FOR DELETE
USING (
  auth.uid() = teacher_id AND
  (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'teacher'
);

-- Policy: Allow authenticated students to view all batches (so they can join)
CREATE POLICY "Allow authenticated users to view all batches"
ON public.batches
FOR SELECT
TO authenticated
USING (
  (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'student'
);
