-- GEOVEX Admin-only content management schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '',
 role text not null default 'admin' check(role in ('admin'))
);
-- New users are NOT automatically granted admin. Only project owner promotes trusted admin.
create table if not exists public.services(
 id uuid primary key default gen_random_uuid(), title text not null, description text default '',
 created_at timestamptz not null default now()
);
create table if not exists public.projects(
 id uuid primary key default gen_random_uuid(), title text not null, category text default '',
 description text default '', image_url text, created_at timestamptz not null default now()
);
create table if not exists public.courses(
 id uuid primary key default gen_random_uuid(), title text not null, description text default '',
 fee numeric(10,2) not null default 0 check(fee>=0), created_at timestamptz not null default now()
);
create table if not exists public.inquiries(
 id uuid primary key default gen_random_uuid(), name text not null, phone text not null,
 service text, message text, created_at timestamptz not null default now()
);
create or replace function public.is_geovex_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.projects enable row level security;
alter table public.courses enable row level security;
alter table public.inquiries enable row level security;
create policy "admin read own profile" on public.profiles for select using(id=auth.uid() and public.is_geovex_admin());
create policy "public read services" on public.services for select using(true);
create policy "admin manage services" on public.services for all using(public.is_geovex_admin()) with check(public.is_geovex_admin());
create policy "public read projects" on public.projects for select using(true);
create policy "admin manage projects" on public.projects for all using(public.is_geovex_admin()) with check(public.is_geovex_admin());
create policy "public read courses" on public.courses for select using(true);
create policy "admin manage courses" on public.courses for all using(public.is_geovex_admin()) with check(public.is_geovex_admin());
create policy "public submit inquiry" on public.inquiries for insert with check(true);
create policy "admin read inquiries" on public.inquiries for select using(public.is_geovex_admin());
create policy "admin delete inquiries" on public.inquiries for delete using(public.is_geovex_admin());
-- ADMIN SETUP:
-- 1. Create your own user in Supabase Authentication > Users (invite/create user).
-- 2. Copy that exact user UUID.
-- 3. Run this, replacing UUID and name:
-- insert into public.profiles(id,full_name,role) values('YOUR-USER-UUID','GEOVEX Admin','admin');
-- Do not expose service_role key in browser code.
