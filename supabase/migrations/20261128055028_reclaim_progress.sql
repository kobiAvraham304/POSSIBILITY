create table public.reclaim_progress(
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 route_key text not null check(route_key ~ '^tax-20[0-9]{2}$' or route_key in ('bank-funds','tax-coordination-2026')),
 step integer not null default 0 check(step between 0 and 2),
 state text not null default 'working' check(state in ('working','done','dismissed')),
 received integer check(received between 0 and 200000000),
 goal_id uuid references public.intents(id) on delete set null,
 updated_at timestamptz not null default now(),
 primary key(user_id,route_key),
 check((state='done' and step=2 and received is not null) or (state<>'done' and received is null)),
 check(route_key<>'tax-coordination-2026' or received is null or received=0),
 check(goal_id is null or (state='done' and received>0))
);
create index reclaim_progress_goal_idx on public.reclaim_progress(goal_id);
alter table public.reclaim_progress enable row level security;
revoke all on public.reclaim_progress from public,anon,authenticated;
grant select,delete on public.reclaim_progress to authenticated;
grant insert(route_key,step,state,received,goal_id),update(step,state,received,goal_id) on public.reclaim_progress to authenticated;
create policy reclaim_read on public.reclaim_progress for select to authenticated using ((select auth.uid())=user_id);
create policy reclaim_delete on public.reclaim_progress for delete to authenticated using ((select auth.uid())=user_id);
create policy reclaim_insert on public.reclaim_progress for insert to authenticated with check ((select auth.uid())=user_id and (goal_id is null or exists(select 1 from public.intents i where i.id=goal_id and i.user_id=(select auth.uid()))));
create policy reclaim_update on public.reclaim_progress for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id and (goal_id is null or exists(select 1 from public.intents i where i.id=goal_id and i.user_id=(select auth.uid()))));
create function public.touch_reclaim_progress() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now();return new;end $$;
revoke all on function public.touch_reclaim_progress() from public,anon,authenticated;
create trigger reclaim_touch before update on public.reclaim_progress for each row execute function public.touch_reclaim_progress();