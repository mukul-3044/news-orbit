-- NewsBloom BD Phase 10.1: private advertisement campaign management.
-- Run once in the existing Supabase project's SQL Editor before enabling the UI.
-- This migration does not alter existing news, profiles or editorial policies.
begin;

do $$
begin
  if to_regprocedure('public.current_user_role()') is null then
    raise exception 'Existing current_user_role() function required; check Phase 9 schema.';
  end if;
end
$$;

create table if not exists public.ad_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  advertiser_name text not null check (char_length(btrim(advertiser_name)) between 1 and 120),
  placement text not null check (placement in (
    'homepage_top', 'homepage_feed', 'homepage_sidebar',
    'article_top', 'article_inline', 'article_bottom'
  )),
  status text not null default 'draft' check (status in ('draft','active','paused','archived')),
  image_url text check (image_url is null or (char_length(image_url) <= 2048 and image_url ~ '^https://[^[:space:]]+$')),
  target_url text check (target_url is null or (char_length(target_url) <= 2048 and target_url ~ '^https://[^[:space:]]+$')),
  alt_text text not null default '' check (char_length(alt_text) <= 160),
  starts_at timestamptz,
  ends_at timestamptz,
  priority integer not null default 0 check (priority between 0 and 100),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ad_campaign_valid_dates check (starts_at is null or ends_at is null or ends_at > starts_at),
  constraint ad_campaign_active_creative check (
    status <> 'active' or (image_url is not null and target_url is not null and char_length(btrim(alt_text)) > 0)
  )
);

create index if not exists ad_campaigns_placement_schedule_idx
  on public.ad_campaigns (placement, status, priority desc, starts_at, ends_at);
create index if not exists ad_campaigns_created_at_idx
  on public.ad_campaigns (created_at desc);

alter table public.ad_campaigns enable row level security;

-- Admin only. An archive replaces permanent deletion.
-- Keep public read access disabled until Phase 10.2's serving mechanism exists.
revoke all on public.ad_campaigns from public, anon, authenticated;
grant select on public.ad_campaigns to authenticated;
grant insert (name, advertiser_name, placement, status, image_url, target_url, alt_text, starts_at, ends_at, priority)
  on public.ad_campaigns to authenticated;
grant update (name, advertiser_name, placement, status, image_url, target_url, alt_text, starts_at, ends_at, priority)
  on public.ad_campaigns to authenticated;

drop policy if exists "NB admin read campaigns" on public.ad_campaigns;
create policy "NB admin read campaigns" on public.ad_campaigns
  for select to authenticated using ((select public.current_user_role()) = 'admin');

drop policy if exists "NB admin create campaigns" on public.ad_campaigns;
create policy "NB admin create campaigns" on public.ad_campaigns
  for insert to authenticated with check (
    (select public.current_user_role()) = 'admin' and created_by = (select auth.uid())
  );

drop policy if exists "NB admin edit campaigns" on public.ad_campaigns;
create policy "NB admin edit campaigns" on public.ad_campaigns
  for update to authenticated using ((select public.current_user_role()) = 'admin')
  with check ((select public.current_user_role()) = 'admin');

create or replace function public.nb_ad_campaign_touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists nb_ad_campaign_touch on public.ad_campaigns;
create trigger nb_ad_campaign_touch before update on public.ad_campaigns
  for each row execute function public.nb_ad_campaign_touch_updated_at();

commit;
