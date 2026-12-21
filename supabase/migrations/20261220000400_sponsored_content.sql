-- NewsBloom BD Phase 9.5: explicitly labelled sponsored stories.
-- All existing stories remain ordinary editorial stories by default.
begin;

alter table public.stories
  add column if not exists is_sponsored boolean not null default false,
  add column if not exists sponsor_name text,
  add column if not exists sponsor_url text;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid='public.stories'::regclass and conname='nb_story_sponsor_fields') then
    alter table public.stories add constraint nb_story_sponsor_fields check (
      (not is_sponsored and sponsor_name is null and sponsor_url is null)
      or (is_sponsored and sponsor_name is not null
        and char_length(btrim(sponsor_name)) between 1 and 120
        and (sponsor_url is null or (char_length(sponsor_url) <= 2048 and sponsor_url ~ '^https://[^[:space:]]+$'))
        and not is_breaking)
    );
  end if;
end
$$;

-- Published sponsorship details are intentionally public; existing story RLS
-- continues to restrict access to drafts and pending stories.
grant select (is_sponsored, sponsor_name, sponsor_url) on public.stories to anon, authenticated;
grant insert (is_sponsored, sponsor_name, sponsor_url) on public.stories to authenticated;
grant update (is_sponsored, sponsor_name, sponsor_url) on public.stories to authenticated;

create or replace function public.nb_guard_story_sponsorship()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  changed boolean;
  sponsor_publish boolean := false;
begin
  if tg_op = 'INSERT' then
    changed := new.is_sponsored or new.sponsor_name is not null or new.sponsor_url is not null;
    if new.is_sponsored and new.status = 'published' then
      raise exception 'Create sponsored stories as draft or pending before publication.';
    end if;
  else
    changed := new.is_sponsored is distinct from old.is_sponsored
      or new.sponsor_name is distinct from old.sponsor_name
      or new.sponsor_url is distinct from old.sponsor_url;
    sponsor_publish := new.is_sponsored and new.status = 'published' and old.status <> 'published';
    if old.is_sponsored and old.status = 'published' and not new.is_sponsored then
      raise exception 'Unpublish this sponsored story before correcting its sponsorship label.';
    end if;
  end if;

  if (changed or sponsor_publish) and coalesce(public.current_user_role(), '') <> 'admin' then
    raise exception 'Only an Admin can change sponsorship details or publish sponsored stories.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists nb_guard_story_sponsorship on public.stories;
create trigger nb_guard_story_sponsorship before insert or update on public.stories
  for each row execute function public.nb_guard_story_sponsorship();

commit;
