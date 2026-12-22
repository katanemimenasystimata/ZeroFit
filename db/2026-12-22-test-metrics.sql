-- Zero Fit · μέτρηση για το τεστ των 4 εβδομάδων.
-- Κρατά μόνο: ποια μέρα άνοιξε κάποιος την εφαρμογή και ποιος τον κάλεσε.
-- Οι πίνακες δεν διαβάζονται απευθείας από κανέναν· μόνο μέσα από τις συναρτήσεις.
begin;

create table public.usage_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create table public.invite_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique
);
create table public.referrals (
  user_id uuid primary key references auth.users(id) on delete cascade,
  inviter uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.usage_days enable row level security;
alter table public.invite_codes enable row level security;
alter table public.referrals enable row level security;
revoke all on public.usage_days, public.invite_codes, public.referrals from anon, authenticated;

-- Μία εγγραφή τη μέρα, με ώρα Ελλάδας από τον server (όχι από το κινητό).
create function public.zf_ping() returns void
language sql security definer set search_path = '' as $$
  insert into public.usage_days(user_id, day)
  select auth.uid(), (now() at time zone 'Europe/Athens')::date
  where auth.uid() is not null
  on conflict do nothing
$$;

create function public.zf_invite_code() returns text
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  insert into public.invite_codes(user_id, code)
  values (auth.uid(), substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  on conflict (user_id) do nothing;
  select code into c from public.invite_codes where user_id = auth.uid();
  return c;
end $$;

-- Δέχεται πρόσκληση μόνο νέος λογαριασμός (έως 7 ημερών), μία φορά,
-- και μόνο από κάποιον που υπήρχε πριν από αυτόν.
create function public.zf_claim_invite(p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare inv uuid; mine timestamptz; n int;
begin
  select created_at into mine from auth.users where id = auth.uid();
  if mine is null or mine < now() - interval '7 days' then return false; end if;
  select i.user_id into inv from public.invite_codes i join auth.users u on u.id = i.user_id
   where i.code = lower(trim(p_code)) and i.user_id <> auth.uid() and u.created_at < mine;
  if inv is null then return false; end if;
  insert into public.referrals(user_id, inviter) values (auth.uid(), inv) on conflict do nothing;
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- Σύνοψη μόνο για τον διαχειριστή. Ο ίδιος δεν μετριέται.
create function public.zf_test_summary() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'users', (select count(*) from auth.users u where not exists (select 1 from public.admins a where a.user_id = u.id)),
    'weeks', (select coalesce(jsonb_agg(jsonb_build_object('week', w, 'active', active, 'steady', steady) order by w desc), '[]')
      from (select w, count(*) active, count(*) filter (where d >= 3) steady
            from (select date_trunc('week', day)::date w, user_id, count(*) d from public.usage_days x
                  where not exists (select 1 from public.admins a where a.user_id = x.user_id)
                    and day >= date_trunc('week', (now() at time zone 'Europe/Athens'))::date - 49
                  group by 1, 2) t group by w) s),
    'invited', (select coalesce(jsonb_agg(jsonb_build_object(
        'name', coalesce(n.raw_user_meta_data->>'username', '—'),
        'by', coalesce(i.raw_user_meta_data->>'username', '—'),
        'on', (r.created_at at time zone 'Europe/Athens')::date) order by r.created_at desc), '[]')
      from public.referrals r join auth.users n on n.id = r.user_id left join auth.users i on i.id = r.inviter)
  );
end $$;

revoke all on function public.zf_ping(), public.zf_invite_code(), public.zf_claim_invite(text), public.zf_test_summary() from public, anon;
grant execute on function public.zf_ping(), public.zf_invite_code(), public.zf_claim_invite(text), public.zf_test_summary() to authenticated;
commit;

-- Αναίρεση:
-- drop function public.zf_ping(), public.zf_invite_code(), public.zf_claim_invite(text), public.zf_test_summary();
-- drop table public.usage_days, public.invite_codes, public.referrals;
