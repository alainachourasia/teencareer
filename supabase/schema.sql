-- TeenCareer database schema. Run this whole file once in the Supabase SQL editor.
-- It is safe to run again: everything uses "if not exists" or "create or replace".
--
-- How postings flow:
--   * Anyone can READ rows with status = 'approved' (and only the public columns).
--   * A signed-in user can SUBMIT a row, but only as status = 'pending'.
--   * Importers and the daily search use the service_role key (it bypasses the
--     rules below) and are kept out of public view until you approve them.
--   * You approve a posting by setting status = 'approved' in the Table Editor.

create table if not exists public.postings (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  source text not null check (source in ('submission', 'usajobs', 'web_search')),
  -- Link to the original posting. (A posting covering several states becomes one
  -- row per state, so this is not unique. See the unique rule at the bottom.)
  source_url text,
  -- The source's own id (USAJOBS id plus state, or a hash of the URL for web finds).
  -- Together with source it keeps the same posting from being stored twice.
  external_id text,
  submitted_by uuid default auth.uid() references auth.users (id) on delete set null,

  category text not null check (category in (
    'arts', 'sports', 'food', 'retail', 'kids', 'animals', 'tech', 'health', 'office'
  )),
  title text not null check (char_length(title) between 3 and 140),
  employer text not null check (char_length(employer) between 2 and 140),
  type text not null check (type in ('job', 'internship', 'seasonal', 'gig', 'program')),
  description text not null check (char_length(description) between 10 and 1500),
  min_age integer not null check (min_age between 14 and 18),
  state text not null check (state ~ '^[A-Z]{2}$'),
  city text not null check (char_length(city) between 2 and 80),
  paid boolean not null,
  pay text check (pay is null or char_length(pay) <= 120),
  hours text not null check (char_length(hours) between 2 and 160),
  apply_url text check (apply_url is null or apply_url ~* '^https://'),
  apply_note text check (apply_note is null or char_length(apply_note) <= 240),
  opens date,
  deadline date,
  seasonal boolean not null default false,
  verified boolean not null default false,
  last_confirmed date not null default current_date,

  -- Private fields for the reviewer. Never shown to the public.
  review_notes text check (review_notes is null or char_length(review_notes) <= 600),
  retrieved_at timestamptz,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,

  unique (source, external_id),
  check (apply_url is not null or apply_note is not null)
);

create index if not exists postings_status_state_idx on public.postings (status, state);

alter table public.postings enable row level security;

-- New tables in Supabase start with broad grants. Remove them, then give back
-- only what the website needs.
revoke all on public.postings from anon, authenticated;

-- Public can read only these columns (not submitted_by, review_notes, etc.).
grant select (
  id, source, source_url, category, title, employer, type, description, min_age,
  state, city, paid, pay, hours, apply_url, apply_note, opens, deadline, seasonal,
  verified, last_confirmed, retrieved_at
) on public.postings to anon, authenticated;

-- Signed-in users can submit, and only these columns. Everything else uses defaults.
grant insert (
  status, source, verified, category, title, employer, type, description, min_age,
  state, city, paid, pay, hours, apply_url, apply_note, deadline
) on public.postings to authenticated;

drop policy if exists "Anyone can read approved postings" on public.postings;
create policy "Anyone can read approved postings"
  on public.postings for select
  to anon, authenticated
  using (status = 'approved');

drop policy if exists "Signed-in users can submit pending postings" on public.postings;
create policy "Signed-in users can submit pending postings"
  on public.postings for insert
  to authenticated
  with check (
    status = 'pending'
    and source = 'submission'
    and verified = false
    and submitted_by = (select auth.uid())
  );

-- At most 10 submissions per person per day, to limit spam.
create or replace function public.limit_daily_submissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.source = 'submission'
     and (
       select count(*) from public.postings
       where submitted_by = new.submitted_by
         and created_at > now() - interval '1 day'
     ) >= 10
  then
    raise exception 'Too many postings submitted today. Please try again tomorrow.';
  end if;
  return new;
end;
$$;

drop trigger if exists limit_daily_submissions on public.postings;
create trigger limit_daily_submissions
  before insert on public.postings
  for each row execute function public.limit_daily_submissions();

-- How many accounts are in each state. Only the daily jobs (service_role) may call
-- it, and it returns counts only, never emails or ids.
create or replace function public.user_state_counts()
returns table (state text, users bigint)
language sql
security definer
set search_path = ''
as $$
  select upper(raw_user_meta_data ->> 'state') as state, count(*) as users
  from auth.users
  where raw_user_meta_data ->> 'state' is not null
  group by 1
$$;

revoke all on function public.user_state_counts() from public, anon, authenticated;
grant execute on function public.user_state_counts() to service_role;

-- Lets a signed-in teen delete their own account (used by the Account page).
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
