create or replace function public.research_usage(p_user uuid) returns jsonb language sql security invoker set search_path='' as $$
 select jsonb_build_object('personal_used',(select count(*) from public.research_budget where user_id=p_user and created_at>now()-interval '24 hours'),'personal_limit',3,'system_used',(select count(*) from public.research_budget where created_at>now()-interval '24 hours'),'system_limit',15,'monthly_used',(select count(*) from public.research_budget where created_at>now()-interval '31 days'),'monthly_limit',450,'requests_used',(select coalesce(sum(request_count),0) from public.research_jobs where user_id=p_user and created_at>now()-interval '24 hours'),'next_reset',(select min(created_at)+interval '24 hours' from public.research_budget where user_id=p_user and created_at>now()-interval '24 hours'));
$$;
revoke all on function public.research_usage(uuid) from public,anon,authenticated;
grant execute on function public.research_usage(uuid) to service_role;
create table public.support_requests(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,kind text not null check(kind in ('privacy','accessibility','correction','deletion','support')),message text not null check(char_length(message) between 5 and 2000),created_at timestamptz not null default now());
create index support_requests_owner_idx on public.support_requests(user_id,created_at);
alter table public.support_requests enable row level security;
revoke all on public.support_requests from public,anon,authenticated;
grant select,insert on public.support_requests to service_role;
grant select on public.support_requests to authenticated;
grant insert(kind,message) on public.support_requests to authenticated;
create policy support_read on public.support_requests for select to authenticated using ((select auth.uid())=user_id);
create policy support_add on public.support_requests for insert to authenticated with check ((select auth.uid())=user_id);