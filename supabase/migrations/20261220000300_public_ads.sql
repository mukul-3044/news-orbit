-- NewsBloom BD Phase 9.3: limited public advertisement selection.
-- Campaign management remains private under the Phase 9.1 RLS policies.
begin;

create or replace function public.nb_public_ad_campaigns(p_placements text[])
returns table (
  id uuid,
  placement text,
  image_url text,
  mobile_image_url text,
  target_url text,
  alt_text text,
  ends_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct on (c.placement)
    c.id, c.placement, c.image_url, c.mobile_image_url,
    c.target_url, c.alt_text, c.ends_at
  from public.ad_campaigns as c
  where c.placement = any(p_placements)
    and c.placement in ('homepage_top','homepage_feed','homepage_sidebar',
      'article_top','article_inline','article_bottom')
    and c.status = 'active'
    and (c.starts_at is null or c.starts_at <= now())
    and (c.ends_at is null or c.ends_at > now())
    and c.image_url is not null
    and c.target_url is not null
    and btrim(c.alt_text) <> ''
  order by c.placement, c.priority desc, c.created_at desc, c.id asc
$$;

-- Only deliberately exposed display fields are returned. No campaign-management
-- fields or direct public SELECT access on the table are granted.
revoke all on function public.nb_public_ad_campaigns(text[]) from public, anon, authenticated;
grant execute on function public.nb_public_ad_campaigns(text[]) to anon, authenticated;

commit;
