-- GEOVEX starter schema for Supabase PostgreSQL
-- Review and test in a new Supabase project before production use.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  fee numeric(10,2) not null default 0 check (fee >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  enrolled_at timestamptz not null default now(),
  unique(student_id, course_id)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  method text,
  reference text,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  content_url text,
  scheduled_at timestamptz,
  is_published boolean not null default false
);

create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  file_path text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.payments enable row level security;
alter table public.lessons enable row level security;
alter table public.study_materials enable row level security;

create policy "profiles read own or admin" on public.profiles
for select using (id = auth.uid() or public.is_admin());
create policy "profiles update own basic profile" on public.profiles
for update using (id = auth.uid()) with check (id = auth.uid() and role = 'student');
create policy "admins manage profiles" on public.profiles
for all using (public.is_admin()) with check (public.is_admin());

create policy "active courses visible" on public.courses
for select using (is_active or public.is_admin());
create policy "admins manage courses" on public.courses
for all using (public.is_admin()) with check (public.is_admin());

create policy "students view own enrollments" on public.enrollments
for select using (student_id = auth.uid() or public.is_admin());
create policy "students request enrollment" on public.enrollments
for insert with check (student_id = auth.uid() and status = 'pending');
create policy "admins manage enrollments" on public.enrollments
for all using (public.is_admin()) with check (public.is_admin());

create policy "students view own payments" on public.payments
for select using (
  public.is_admin() or exists (
    select 1 from public.enrollments e
    where e.id = enrollment_id and e.student_id = auth.uid()
  )
);
create policy "students submit pending payment" on public.payments
for insert with check (
  status = 'pending' and exists (
    select 1 from public.enrollments e
    where e.id = enrollment_id and e.student_id = auth.uid()
  )
);
create policy "admins manage payments" on public.payments
for all using (public.is_admin()) with check (public.is_admin());

create policy "published lessons visible" on public.lessons
for select using (is_published or public.is_admin());
create policy "admins manage lessons" on public.lessons
for all using (public.is_admin()) with check (public.is_admin());

create policy "materials visible to enrolled students" on public.study_materials
for select using (
  public.is_admin() or exists (
    select 1 from public.enrollments e
    where e.course_id = study_materials.course_id
      and e.student_id = auth.uid()
      and e.status = 'approved'
  )
);
create policy "admins manage materials" on public.study_materials
for all using (public.is_admin()) with check (public.is_admin());

-- IMPORTANT ADMIN BOOTSTRAP:
-- Create your account using Supabase Auth, then set role='admin' for that exact user UUID
-- manually in the SQL editor while signed in as the project owner.
-- Never expose the service_role key in browser JavaScript.
