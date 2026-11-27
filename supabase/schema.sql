create extension if not exists pgcrypto;
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade, full_name text default '', role text not null default 'journalist' check(role in ('admin','editor','journalist')));
create table public.stories(id uuid primary key default gen_random_uuid(),slug text unique not null,title_bn text not null,title_en text default '',excerpt_bn text,excerpt_en text,body_bn text,body_en text,category text not null,image_url text,status text not null default 'draft' check(status in ('draft','pending','published','rejected')),is_breaking boolean default false,author_id uuid references public.profiles(id),editor_id uuid references public.profiles(id),created_at timestamptz default now(),published_at timestamptz);
alter table public.profiles enable row level security; alter table public.stories enable row level security;
create policy "Public read published" on public.stories for select using(status='published');
create policy "Journalist read own" on public.stories for select to authenticated using(author_id=auth.uid());
create policy "Journalist insert own" on public.stories for insert to authenticated with check(author_id=auth.uid());
-- Admin/editor role permissions must be added after secure role-provisioning is implemented. Never expose service-role keys in browser code.
