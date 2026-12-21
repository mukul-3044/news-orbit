-- Add a service-only atomic view/referral recorder with expiring replay receipts.
-- Existing counters, roles, and legacy functions are preserved for compatibility.
begin;

create table if not exists public.nb_article_view_receipts (
  event_id uuid primary key,
  expires_at timestamptz not null
);
create index if not exists nb_article_view_receipts_expiry_idx
  on public.nb_article_view_receipts(expires_at);
alter table public.nb_article_view_receipts enable row level security;
revoke all on public.nb_article_view_receipts from public, anon, authenticated, service_role;

create or replace function public.nb_record_article_view(
  p_event_id uuid, p_slug text, p_source text, p_expires_at timestamptz
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_event_id is null or p_slug is null or char_length(btrim(p_slug)) = 0
     or char_length(p_slug) > 300 or p_source is null
     or p_source not in ('facebook','whatsapp','google','direct','other')
     or p_expires_at is null or p_expires_at <= now()
     or p_expires_at > now() + interval '6 hours 2 minutes' then
    raise exception 'Invalid article view' using errcode = '22023';
  end if;

  if not exists (select 1 from public.stories s
    where s.slug = p_slug and s.status = 'published') then
    return;
  end if;

  insert into public.nb_article_view_receipts(event_id,expires_at)
  values(p_event_id,p_expires_at)
  on conflict (event_id) do nothing;
  if not found then return; end if;

  -- Both counters commit together; a failure rolls back the replay receipt too.
  perform public.increment_story_view(p_slug);
  perform public.increment_story_referral(p_slug,p_source);

  -- Opportunistic bounded cleanup. Expired tickets cannot be replayed even
  -- after their receipts are removed. No visitor identifiers are stored.
  if random() < 0.02 then
    delete from public.nb_article_view_receipts
    where event_id in (
      select r.event_id from public.nb_article_view_receipts r
      where r.expires_at < now()
      order by r.expires_at
      limit 1000
      for update skip locked
    );
  end if;
end;
$$;

revoke all on function public.nb_record_article_view(uuid,text,text,timestamptz)
  from public, anon, authenticated, service_role;
grant execute on function public.nb_record_article_view(uuid,text,text,timestamptz) to service_role;
commit;
