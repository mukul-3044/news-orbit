-- NewsBloom BD Phase 9.5 completion: privacy-minimal campaign measurement.
-- Run in the existing Supabase project after the four advertisement migrations.
-- No existing campaigns, articles, users or storage objects are changed.
begin;

create table if not exists public.nb_ad_events (
  event_id uuid not null,
  event_type text not null check (event_type in ('impression','click')),
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  placement text not null check (placement in (
    'homepage_top','homepage_feed','homepage_sidebar',
    'article_top','article_inline','article_bottom'
  )),
  occurred_at timestamptz not null default now(),
  primary key (event_id, event_type)
);

create index if not exists nb_ad_events_period_idx
  on public.nb_ad_events (occurred_at, campaign_id, event_type);

alter table public.nb_ad_events enable row level security;
-- No client policies: direct reads and writes are intentionally disabled.
revoke all on public.nb_ad_events from public, anon, authenticated, service_role;

create or replace function public.nb_record_ad_event(
  p_campaign_id uuid, p_placement text, p_event_type text, p_event_id uuid
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_campaign_id is null or p_event_id is null
     or p_placement is null or p_event_type is null
     or p_event_type not in ('impression','click') then
    raise exception 'Invalid advertisement event' using errcode = '22023';
  end if;

  -- Only count an event for a still-active campaign at the signed placement.
  insert into public.nb_ad_events(event_id,event_type,campaign_id,placement)
  select p_event_id,p_event_type,c.id,c.placement
  from public.ad_campaigns c
  where c.id = p_campaign_id and c.placement = p_placement
    and c.status = 'active'
    and (c.starts_at is null or c.starts_at <= now())
    and (c.ends_at is null or c.ends_at > now())
    and c.image_url is not null and c.target_url is not null
  on conflict (event_id,event_type) do nothing;
end;
$$;

revoke all on function public.nb_record_ad_event(uuid,text,text,uuid) from public, anon, authenticated, service_role;
grant execute on function public.nb_record_ad_event(uuid,text,text,uuid) to service_role;

create or replace function public.nb_admin_ad_performance(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if (select auth.uid()) is null or
     coalesce(public.current_user_role(), '') <> 'admin' then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_days is null or p_days not in (7,30,90) then
    raise exception 'Invalid date range' using errcode = '22023';
  end if;

  with counts as (
    select e.campaign_id,
      count(*) filter (where e.event_type = 'impression') as impressions,
      count(*) filter (where e.event_type = 'click') as clicks
    from public.nb_ad_events e
    where e.occurred_at >= now() - make_interval(days => p_days)
      and e.occurred_at <= now()
    group by e.campaign_id
  ), campaigns as (
    select c.id,c.name,c.advertiser_name,c.status,c.placement,
      coalesce(s.impressions,0)::bigint as impressions,
      coalesce(s.clicks,0)::bigint as clicks
    from public.ad_campaigns c
    left join counts s on s.campaign_id = c.id
  ), totals as (
    select count(*) as campaign_count,
      coalesce(sum(impressions),0) as impressions,
      coalesce(sum(clicks),0) as clicks
    from campaigns
  ), ranked as (
    select *
    from campaigns
    order by impressions desc, clicks desc, id
    limit 200
  )
  select jsonb_build_object(
    'campaign_count', t.campaign_count,
    'impressions', t.impressions,
    'clicks', t.clicks,
    'campaigns', coalesce((select jsonb_agg(to_jsonb(r)
      order by r.impressions desc,r.clicks desc,r.id) from ranked r),'[]'::jsonb)
  ) into result from totals t;
  return result;
end;
$$;

revoke all on function public.nb_admin_ad_performance(integer) from public, anon, authenticated, service_role;
grant execute on function public.nb_admin_ad_performance(integer) to authenticated;

commit;
