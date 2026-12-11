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

-- =====================================================================
-- ADMINS
-- Admins can review postings and see who did what. Being an admin is a row in
-- public.admins, so it is tracked separately from normal accounts and can't be
-- granted from the website. Add one yourself in the SQL editor:
--
--   insert into public.admins (user_id, note)
--   select id, 'owner' from auth.users where email = 'you@example.com';
--
-- Remove one with:  delete from public.admins where user_id = '...';
-- Every admin action below checks admin status inside the database and is
-- written to public.admin_actions.
-- =====================================================================

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'admin' check (role in ('admin')),
  added_at timestamptz not null default now(),
  note text check (note is null or char_length(note) <= 200)
);

alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
-- A signed-in user can only ask "am I an admin?" (they can see only their own row).
grant select (user_id, role) on public.admins to authenticated;

drop policy if exists "Users can see their own admin row" on public.admins;
create policy "Users can see their own admin row"
  on public.admins for select
  to authenticated
  using (user_id = (select auth.uid()));

create table if not exists public.admin_actions (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users (id) on delete set null,
  admin_email text, -- kept so the log still makes sense if the account is deleted
  action text not null,
  target_ids uuid[],
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.admin_actions enable row level security;
revoke all on public.admin_actions from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Used inside the admin functions below. Not callable from the website.
create or replace function public.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.require_admin() from public, anon, authenticated;

create or replace function public.admin_list_postings(p_status text default 'pending', p_limit integer default 200)
returns table (
  id uuid, status text, source text, source_url text, category text, title text,
  employer text, type text, description text, min_age integer, state text, city text,
  paid boolean, pay text, hours text, apply_url text, apply_note text, opens date,
  deadline date, seasonal boolean, verified boolean, last_confirmed date,
  review_notes text, retrieved_at timestamptz, created_at timestamptz, reviewed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if p_status not in ('pending', 'approved', 'rejected') then
    raise exception 'Invalid status';
  end if;
  return query
    select p.id, p.status, p.source, p.source_url, p.category, p.title, p.employer, p.type,
           p.description, p.min_age, p.state, p.city, p.paid, p.pay, p.hours, p.apply_url,
           p.apply_note, p.opens, p.deadline, p.seasonal, p.verified, p.last_confirmed,
           p.review_notes, p.retrieved_at, p.created_at, p.reviewed_at
    from public.postings p
    where p.status = p_status
    order by p.created_at desc
    limit least(greatest(p_limit, 1), 500);
end;
$$;

-- Approve, reject, or send back to pending. Approving also marks a posting verified.
create or replace function public.admin_review_postings(p_ids uuid[], p_status text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed integer;
begin
  perform public.require_admin();
  if p_status not in ('approved', 'rejected', 'pending') then
    raise exception 'Invalid status';
  end if;
  if p_ids is null or cardinality(p_ids) = 0 or cardinality(p_ids) > 200 then
    raise exception 'Choose between 1 and 200 postings';
  end if;

  update public.postings
  set status = p_status,
      verified = (p_status = 'approved'),
      reviewed_at = now(),
      last_confirmed = case when p_status = 'approved' then current_date else last_confirmed end
  where id = any (p_ids) and status <> p_status;
  get diagnostics changed = row_count;

  insert into public.admin_actions (admin_id, admin_email, action, target_ids, details)
  values (
    (select auth.uid()),
    (select email from auth.users where id = (select auth.uid())),
    'review_postings', p_ids,
    jsonb_build_object('status', p_status, 'requested', cardinality(p_ids), 'changed', changed)
  );
  return changed;
end;
$$;

-- Fix details on one posting. A null argument leaves that field unchanged.
create or replace function public.admin_update_posting(
  p_id uuid,
  p_min_age integer default null,
  p_title text default null,
  p_description text default null,
  p_pay text default null,
  p_hours text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.postings
  set min_age = coalesce(p_min_age, min_age),
      title = coalesce(p_title, title),
      description = coalesce(p_description, description),
      pay = coalesce(p_pay, pay),
      hours = coalesce(p_hours, hours)
  where id = p_id;
  if not found then
    raise exception 'Posting not found';
  end if;

  insert into public.admin_actions (admin_id, admin_email, action, target_ids, details)
  values (
    (select auth.uid()),
    (select email from auth.users where id = (select auth.uid())),
    'update_posting', array[p_id],
    jsonb_strip_nulls(jsonb_build_object(
      'min_age', p_min_age, 'title', p_title, 'description', p_description,
      'pay', p_pay, 'hours', p_hours
    ))
  );
end;
$$;

create or replace function public.admin_list_admins()
returns table (user_id uuid, email text, role text, added_at timestamptz, note text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
    select a.user_id, u.email::text, a.role, a.added_at, a.note
    from public.admins a
    left join auth.users u on u.id = a.user_id
    order by a.added_at;
end;
$$;

create or replace function public.admin_audit_log(p_limit integer default 100)
returns table (id bigint, created_at timestamptz, admin_email text, action text, target_count integer, details jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
    select l.id, l.created_at, l.admin_email, l.action,
           coalesce(cardinality(l.target_ids), 0), l.details
    from public.admin_actions l
    order by l.created_at desc, l.id desc
    limit least(greatest(p_limit, 1), 500);
end;
$$;

revoke all on function public.admin_list_postings(text, integer) from public, anon;
revoke all on function public.admin_review_postings(uuid[], text) from public, anon;
revoke all on function public.admin_update_posting(uuid, integer, text, text, text, text) from public, anon;
revoke all on function public.admin_list_admins() from public, anon;
revoke all on function public.admin_audit_log(integer) from public, anon;
-- Signed-in users can call these, but each one refuses anyone who is not an admin.
grant execute on function public.admin_list_postings(text, integer) to authenticated;
grant execute on function public.admin_review_postings(uuid[], text) to authenticated;
grant execute on function public.admin_update_posting(uuid, integer, text, text, text, text) to authenticated;
grant execute on function public.admin_list_admins() to authenticated;
grant execute on function public.admin_audit_log(integer) to authenticated;

-- Who has an account and when they last logged in, for the admin page's
-- Sign-ins tab. Admins only. Returns no passwords or tokens. Because many
-- accounts belong to teenagers, every look is written to the activity log.
create or replace function public.admin_list_signins(p_limit integer default 500)
returns table (
  user_id uuid, email text, state text, signed_up_at timestamptz,
  last_sign_in_at timestamptz, email_confirmed boolean, admin boolean
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();

  insert into public.admin_actions (admin_id, admin_email, action)
  values (
    (select auth.uid()),
    (select au.email from auth.users au where au.id = (select auth.uid())),
    'view_signins'
  );

  return query
    select u.id, u.email::text, upper(u.raw_user_meta_data ->> 'state'), u.created_at,
           u.last_sign_in_at, u.email_confirmed_at is not null,
           exists (select 1 from public.admins a where a.user_id = u.id)
    from auth.users u
    order by u.last_sign_in_at desc nulls last, u.created_at desc
    limit least(greatest(p_limit, 1), 1000);
end;
$$;

revoke all on function public.admin_list_signins(integer) from public, anon;
grant execute on function public.admin_list_signins(integer) to authenticated;
