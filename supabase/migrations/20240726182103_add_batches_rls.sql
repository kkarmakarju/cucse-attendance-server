-- 1. Enable RLS on the table
alter table "public"."batches" enable row level security;

-- 2. Create a policy that allows teachers to INSERT new batches.
-- The check ensures that the user performing the action has the role of 'teacher'.
create policy "Allow teachers to create batches"
on "public"."batches"
as permissive
for insert
to authenticated
with check ((auth.jwt() ->> 'user_metadata')::jsonb ->> 'role' = 'teacher');

-- 3. Create a policy that allows any authenticated user to SELECT batches.
-- This is necessary for students to be able to find and join batches.
create policy "Allow authenticated users to view all batches"
on "public"."batches"
as permissive
for select
to authenticated
using (true);

-- 4. Create a policy that allows teachers to UPDATE only their own batches.
-- The check ensures the user's ID matches the teacher_id of the batch.
create policy "Allow teachers to update their own batches"
on "public"."batches"
as permissive
for update
to authenticated
using (auth.uid() = teacher_id)
with check (auth.uid() = teacher_id);

-- 5. Create a policy that allows teachers to DELETE only their own batches.
-- The check ensures the user's ID matches the teacher_id of the batch.
create policy "Allow teachers to delete their own batches"
on "public"."batches"
as permissive
for delete
to authenticated
using (auth.uid() = teacher_id);
