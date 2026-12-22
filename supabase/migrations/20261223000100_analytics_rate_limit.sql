-- Shared analytics budget, limited to signed events accepted by the app.
-- Apply before deploying the new API handlers. Keep old service-only RPCs
-- intact for compatibility with the previous deployment.
begin;

create table if not exists public.nb_analytics_rate_windows (
  client_key text not null check (client_key ~ '^[0-9a-f]{64}$'),
  window_start timestamptz not null,
  hits integer not null check (hits between 1 and 120),
  primary key (client_key, window_start)
);
create index if not exists nb_analytics_rate_windows_expiry_idx
  on public.nb_analytics_rate_windows(window_start);
alter table public.nb_analytics_rate_windows enable row level security;
revoke all on public.nb_analytics_rate_windows from public, anon, authenticated, service_role;

-- Not callable by API clients, including service_role. Both limited
-- recorders invoke it as their owner in the same transaction.
create or replace function public.nb_consume_analytics_budget(p_client_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_window timestamptz := date_trunc('minute', statement_timestamp());
  allowed boolean;
begin
  if p_client_key is null or p_client_key !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid analytics limit key' using errcode = '22023';
  end if;

  -- A single conditional upsert serializes concurrent requests for the
  -- same key/window. Once full, denied requests cannot increment the count.
  insert into public.nb_analytics_rate_windows as w(client_key,window_start,hits)
    values(p_client_key,current_window,1)
    on conflict(client_key,window_start)
    do update set hits = w.hits + 1
    where w.hits < 120
    returning true into allowed;

  -- Bound each cleanup operation. Old counters are never consulted.
  -- Rows may persist longer when traffic stops or cleanup is backlogged.
  if random() < 0.02 then
    delete from public.nb_analytics_rate_windows
    where (client_key,window_start) in (
      select r.client_key,r.window_start
      from public.nb_analytics_rate_windows r
      where r.window_start < current_window - interval '10 minutes'
      order by r.window_start
      limit 1000
      for update skip locked
    );
  end if;

  return coalesce(allowed,false);
end;
$$;
revoke all on function public.nb_consume_analytics_budget(text)
  from public, anon, authenticated, service_role;

create or replace function public.nb_record_limited_ad_event(
  p_client_key text, p_campaign_id uuid, p_placement text,
  p_event_type text, p_event_id uuid
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.nb_consume_analytics_budget(p_client_key) then return false; end if;
  perform public.nb_record_ad_event(p_campaign_id,p_placement,p_event_type,p_event_id);
  return true;
end;
$$;
revoke all on function public.nb_record_limited_ad_event(text,uuid,text,text,uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.nb_record_limited_ad_event(text,uuid,text,text,uuid)
  to service_role;

create or replace function public.nb_record_limited_article_view(
  p_client_key text, p_event_id uuid, p_slug text, p_source text,
  p_expires_at timestamptz
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.nb_consume_analytics_budget(p_client_key) then return false; end if;
  perform public.nb_record_article_view(p_event_id,p_slug,p_source,p_expires_at);
  return true;
end;
$$;
revoke all on function public.nb_record_limited_article_view(text,uuid,text,text,timestamptz)
  from public, anon, authenticated, service_role;
grant execute on function public.nb_record_limited_article_view(text,uuid,text,text,timestamptz)
  to service_role;

commit;
