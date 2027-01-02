-- SnoWeGo: shared reports about closed lifts/runs and lift queues.
--
-- Run once: Supabase dashboard > SQL Editor > New query > paste all > Run.
-- It either runs completely or changes nothing. This file holds no secrets.
--
-- How it works: every report is one new row, and the newest row about a place
-- wins. "Is it still busy? No" is simply a new row with active = false, so
-- nobody ever needs to change or delete a row.

begin;

-- 1. The table ---------------------------------------------------------------

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  -- Same as `slug` in src/data/resorts.ts.
  resort      text not null check (resort ~ '^[a-z0-9-]{1,60}$'),
  kind        text not null check (kind in ('closed', 'queue')),
  place_type  text not null check (place_type in ('lift', 'run')),
  -- OpenStreetMap ID, as in the app's map data, for example way/100063942.
  place       text not null check (place ~ '^(node|way|relation)/[0-9]{1,15}$'),
  -- true: it is closed / there is a queue. false: open again / queue gone.
  active      boolean not null default true,
  created_by  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  constraint queues_are_at_lifts check (kind <> 'queue' or place_type = 'lift')
);

create index reports_current on public.reports (resort, kind, place, created_at desc);
create index reports_by_person on public.reports (created_by, created_at);
create index reports_by_age on public.reports (created_at);

-- 2. Rules the phone can't get around ----------------------------------------
-- The server sets who, when and how long, and limits how much one person can
-- send. This lives in a schema that the Data API does not expose.

create schema if not exists private;
revoke all on schema private from public;

create function private.prepare_report() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  person uuid := auth.uid();
  midnight timestamptz :=
    (date_trunc('day', now() at time zone 'Europe/Paris') + interval '1 day') at time zone 'Europe/Paris';
begin
  if person is null then
    raise exception 'Sign in before sending a report' using errcode = '42501';
  end if;

  -- One at a time per person, so the limits below can't be raced.
  perform pg_advisory_xact_lock(hashtextextended(person::text, 0));

  if (select count(*) from public.reports
      where created_by = person and created_at > now() - interval '10 minutes') >= 10
    or (select count(*) from public.reports
      where created_by = person and created_at > now() - interval '24 hours') >= 100
  then
    -- PT429 makes the Data API answer "429 Too Many Requests".
    raise exception 'Too many reports, try again later' using errcode = 'PT429';
  end if;

  new.created_by := person;
  new.created_at := now();
  -- A queue changes quickly, a closure slowly. Nothing lasts past the day.
  new.expires_at := least(
    now() + case new.kind when 'queue' then interval '30 minutes' else interval '3 hours' end,
    midnight);

  -- Tidy up as we go: reports older than 30 days are removed.
  delete from public.reports where created_at < now() - interval '30 days';

  return new;
end;
$$;

revoke all on function private.prepare_report() from public;

create trigger prepare_report
  before insert on public.reports
  for each row execute function private.prepare_report();

-- 3. Row level security ------------------------------------------------------

alter table public.reports enable row level security;

create policy "Anyone can read reports that have not expired"
  on public.reports for select
  to anon, authenticated
  using (expires_at > now());

create policy "Signed-in people, guests included, can add their own reports"
  on public.reports for insert
  to authenticated
  with check (created_by = (select auth.uid()));

-- No update or delete policy on purpose: nobody can change or remove a report.

-- 4. What the app reads: the newest report for each place --------------------
-- security_invoker makes the view obey the row level security above.

create view public.current_reports
with (security_invoker = true)
as
  select distinct on (resort, kind, place)
    resort, kind, place_type, place, active, created_at, expires_at
  from public.reports
  where expires_at > now()
  order by resort, kind, place, created_at desc;

-- 5. Grants ------------------------------------------------------------------
-- Automatic API access for new tables is off, so each permission is listed.
-- created_by is left out: nobody can see who sent a report.

revoke all on public.reports, public.current_reports from public, anon, authenticated;

grant usage on schema public to anon, authenticated;

grant select (id, resort, kind, place_type, place, active, created_at, expires_at)
  on public.reports to anon, authenticated;
grant insert (resort, kind, place_type, place, active)
  on public.reports to authenticated;
grant select on public.current_reports to anon, authenticated;

commit;

-- Tell the Data API about the new table, then show a result you can check.
notify pgrst, 'reload schema';

select
  case when c.relrowsecurity
    and has_table_privilege('anon', 'public.current_reports', 'select')
    and has_column_privilege('authenticated', 'public.reports', 'place', 'insert')
    and not has_column_privilege('anon', 'public.reports', 'place', 'insert')
    and not has_column_privilege('authenticated', 'public.reports', 'created_by', 'select')
  then 'SnoWeGo reports: ready'
  else 'SnoWeGo reports: something is wrong, send this to Claude'
  end as result
from pg_class c
where c.oid = 'public.reports'::regclass;
