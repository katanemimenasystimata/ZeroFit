-- «Ξέχασα τα στοιχεία μου»: αιτήματα χρηστών και σύνδεσμοι επαναφοράς μίας χρήσης.
-- Κανένα policy: τα γράφει μόνο το edge function recover, τα διαβάζει μόνο ο διαχειριστής μέσω των zf_recovery_*.
create table public.recovery_requests (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('password','username','both')),
  username text check (char_length(username) <= 20),
  who text not null check (char_length(who) <= 60),
  contact text not null check (char_length(contact) <= 80),
  ip_hash text,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index on public.recovery_requests (created_at);
create table public.reset_tokens (
  token_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  used_at timestamptz
);
create index on public.reset_tokens (user_id);
alter table public.recovery_requests enable row level security;
alter table public.reset_tokens enable row level security;
revoke all on public.recovery_requests, public.reset_tokens from anon, authenticated;
grant select, insert, update, delete on public.recovery_requests, public.reset_tokens to service_role;

create function public.zf_recovery_list() returns jsonb
language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'requests', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'username', r.username,
        'who', r.who, 'contact', r.contact, 'at', r.created_at) order by r.created_at), '[]')
      from public.recovery_requests r where r.done_at is null),
    'users', (select coalesce(jsonb_agg(jsonb_build_object('uid', u.id, 'user', u.raw_user_meta_data->>'username')
        order by lower(u.raw_user_meta_data->>'username')), '[]')
      from auth.users u where not exists (select 1 from public.admins a where a.user_id = u.id)));
end $$;

-- Δίνει τον σύνδεσμο μία φορά· στη βάση μένει μόνο το hash. Ο νέος ακυρώνει τους παλιούς.
create function public.zf_recovery_link(p_user uuid) returns text
language plpgsql security definer set search_path to '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if exists (select 1 from public.admins where user_id = p_user) then raise exception 'admin'; end if;
  delete from public.reset_tokens where user_id = p_user or expires_at < now();
  insert into public.reset_tokens(token_hash, user_id) values (encode(extensions.digest(t, 'sha256'), 'hex'), p_user);
  return t;
end $$;

create function public.zf_recovery_done(p_id bigint) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.recovery_requests set done_at = now() where id = p_id;
end $$;

revoke execute on function public.zf_recovery_list(), public.zf_recovery_link(uuid), public.zf_recovery_done(bigint) from public, anon;
grant execute on function public.zf_recovery_list(), public.zf_recovery_link(uuid), public.zf_recovery_done(bigint) to authenticated;
