-- NewsBloom BD Phase 9.2: mobile banner creative and dedicated public image bucket.
-- Requires the previously applied ad_campaigns migration. No existing campaign is deleted.
begin;

alter table public.ad_campaigns
  add column if not exists mobile_image_url text;

do $$
begin
  if not exists (select 1 from pg_constraint
    where conrelid = 'public.ad_campaigns'::regclass and conname = 'ad_campaign_mobile_https') then
    alter table public.ad_campaigns add constraint ad_campaign_mobile_https
      check (mobile_image_url is null or (
        char_length(mobile_image_url) <= 2048 and mobile_image_url ~ '^https://[^[:space:]]+$'
      ));
  end if;
  if not exists (select 1 from pg_class where oid = 'storage.objects'::regclass and relrowsecurity) then
    raise exception 'Storage objects RLS must be enabled before this migration.';
  end if;
end
$$;
grant insert (mobile_image_url) on public.ad_campaigns to authenticated;
grant update (mobile_image_url) on public.ad_campaigns to authenticated;

-- Public by design: these assets are intended for eventual public advertisement display.
-- Do not upload confidential materials; a draft image is accessible to anyone with its URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nb-ad-banners', 'nb-ad-banners', true, 2097152, array['image/jpeg','image/png','image/webp']::text[])
on conflict (id) do nothing;

do $$
begin
  if not exists (
    select 1 from storage.buckets where id = 'nb-ad-banners' and name = 'nb-ad-banners'
      and public is true and file_size_limit = 2097152
      and allowed_mime_types @> array['image/jpeg','image/png','image/webp']::text[]
      and allowed_mime_types <@ array['image/jpeg','image/png','image/webp']::text[]
  ) then
    raise exception 'An existing nb-ad-banners bucket has unexpected settings; inspect it before proceeding.';
  end if;
end
$$;

-- New bucket only. Restrictive fences also prevent broader existing Storage policies
-- from inadvertently granting non-admin uploads or client list/overwrite/delete.
drop policy if exists "NB banners admin upload" on storage.objects;
create policy "NB banners admin upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'nb-ad-banners' and
    (select public.current_user_role()) = 'admin' and
    name ~ '^creatives/[0-9a-f-]{36}-(desktop|mobile)\.(jpg|png|webp)$'
  );

drop policy if exists "NB banners upload fence" on storage.objects;
create policy "NB banners upload fence" on storage.objects
  as restrictive for insert to public with check (
    bucket_id <> 'nb-ad-banners' or (
      (select auth.uid()) is not null and
      (select public.current_user_role()) = 'admin' and
      name ~ '^creatives/[0-9a-f-]{36}-(desktop|mobile)\.(jpg|png|webp)$'
    )
  );

drop policy if exists "NB banners listing fence" on storage.objects;
create policy "NB banners listing fence" on storage.objects
  as restrictive for select to public using (bucket_id <> 'nb-ad-banners');

drop policy if exists "NB banners overwrite fence" on storage.objects;
create policy "NB banners overwrite fence" on storage.objects
  as restrictive for update to public using (bucket_id <> 'nb-ad-banners')
  with check (bucket_id <> 'nb-ad-banners');

drop policy if exists "NB banners deletion fence" on storage.objects;
create policy "NB banners deletion fence" on storage.objects
  as restrictive for delete to public using (bucket_id <> 'nb-ad-banners');

commit;
