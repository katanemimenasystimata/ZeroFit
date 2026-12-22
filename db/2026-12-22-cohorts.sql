-- Zero Fit · ποιοι μένουν, ανά μήνα εγγραφής. Μόνο ανάγνωση, μόνο ο διαχειριστής, μόνο αριθμοί (χωρίς ονόματα).
create function public.zf_cohorts() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return (
    with u as (
      select u.id, date_trunc('month', u.created_at at time zone 'Europe/Athens')::date as m
      from auth.users u where not exists (select 1 from public.admins a where a.user_id = u.id)
    ), c as (select m, count(*) as size from u group by m),
    cells as (
      select c.m, c.size, g.mm::date as mm,
        (select count(distinct d.user_id) from public.usage_days d join u on u.id = d.user_id
          where u.m = c.m and d.day >= g.mm::date and d.day < (g.mm + interval '1 month')::date) as active
      from c cross join lateral generate_series(c.m::timestamp,
        date_trunc('month', now() at time zone 'Europe/Athens'), interval '1 month') as g(mm)
    )
    select coalesce(jsonb_agg(jsonb_build_object('month', m, 'size', size, 'active', active) order by m desc), '[]')
    from (select m, size, jsonb_agg(active order by mm) as active from cells group by m, size) t
  );
end $$;
revoke all on function public.zf_cohorts() from public, anon;
grant execute on function public.zf_cohorts() to authenticated;

-- Αναίρεση: drop function public.zf_cohorts();
