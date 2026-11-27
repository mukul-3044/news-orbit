-- NEWS ORBIT CMS schema for Supabase
create extension if not exists pgcrypto;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '',
 role text not null default 'journalist' check(role in ('admin','editor','journalist')),
 created_at timestamptz not null default now()
);

create table if not exists public.stories (
 id uuid primary key default gen_random_uuid(),
 slug text unique not null,
 title_bn text not null,
 title_en text not null default '',
 excerpt_bn text,
 excerpt_en text,
 body_bn text,
 body_en text,
 category text not null,
 image_url text,
 status text not null default 'draft' check(status in ('draft','pending','published','rejected')),
 is_breaking boolean not null default false,
 author_id uuid references public.profiles(id),
 editor_id uuid references public.profiles(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 published_at timestamptz
);

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
 insert into public.profiles(id, full_name, role)
 values(new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'journalist')
 on conflict(id) do nothing;
 return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.create_profile_for_new_user();

create or replace function public.current_user_role()
returns text language sql stable security definer set search_path = public
as $$
 select role from public.profiles where id = auth.uid()
$$;

alter table public.profiles enable row level security;
alter table public.stories enable row level security;

drop policy if exists "Profiles read self" on public.profiles;
create policy "Profiles read self" on public.profiles for select to authenticated using(id=auth.uid() or public.current_user_role() in ('admin','editor'));

drop policy if exists "Public read published" on public.stories;
create policy "Public read published" on public.stories for select using(status='published');

drop policy if exists "Author read own stories" on public.stories;
create policy "Author read own stories" on public.stories for select to authenticated using(author_id=auth.uid());

drop policy if exists "Editorial read all stories" on public.stories;
create policy "Editorial read all stories" on public.stories for select to authenticated using(public.current_user_role() in ('admin','editor'));

drop policy if exists "Journalists submit own stories" on public.stories;
create policy "Journalists submit own stories" on public.stories for insert to authenticated with check(author_id=auth.uid() and status in ('draft','pending'));

drop policy if exists "Authors edit own drafts" on public.stories;
create policy "Authors edit own drafts" on public.stories for update to authenticated using(author_id=auth.uid() and status in ('draft','rejected')) with check(author_id=auth.uid() and status in ('draft','pending'));

drop policy if exists "Editors manage stories" on public.stories;
create policy "Editors manage stories" on public.stories for all to authenticated using(public.current_user_role() in ('admin','editor')) with check(public.current_user_role() in ('admin','editor'));

-- After creating your first user through Supabase Authentication, promote that user:
-- update public.profiles set role='admin', full_name='Site Administrator'
-- where id = (select id from auth.users where email='YOUR_EMAIL');
-- Run this as project owner in the Supabase SQL editor. Never expose service_role keys.
