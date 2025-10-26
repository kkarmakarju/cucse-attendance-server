
-- Get a claim from the JWT
create or replace function get_my_claim(claim text) returns jsonb as $$
  select nullif(current_setting('request.jwt.claims', true), '')::jsonb -> claim
$$ language sql stable;


-- Enable RLS
alter table public.batches enable row level security;

-- Drop existing policies if they exist to avoid conflicts
drop policy if exists "Allow teachers to insert new batches" on public.batches;
drop policy if exists "Allow owners to read their own batches" on public.batches;
drop policy if exists "Allow owners to update their own batches" on public.batches;
drop policy if exists "Allow owners to delete their own batches" on public.batches;
drop policy if exists "Allow students to read all batches" on public.batches;
drop policy if exists "Allow authenticated users to read batches" on public.batches;

-- Create Policies
create policy "Allow authenticated users to read batches"
on public.batches for select
to authenticated
using (true);

create policy "Allow teachers to insert new batches"
on public.batches for insert
to authenticated
with check ( (get_my_claim('user_metadata'::text) ->> 'role'::text) = 'teacher'::text );

create policy "Allow owners to update their own batches"
on public.batches for update
to authenticated
using ( auth.uid() = teacher_id )
with check ( auth.uid() = teacher_id );

create policy "Allow owners to delete their own batches"
on public.batches for delete
to authenticated
using ( auth.uid() = teacher_id );
