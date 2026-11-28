create table public.deal_requests(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 goal_ids uuid[] not null check(cardinality(goal_ids) between 1 and 4),
 brief text not null check(char_length(brief) between 8 and 600),
 token_hash text not null unique check(token_hash ~ '^[0-9a-f]{64}$'),
 private_target integer check(private_target between 1 and 200000000),
 baseline integer check(baseline between 1 and 800000000),
 state text not null default 'open' check(state in ('open','closed')),
 created_at timestamptz not null default now(),expires_at timestamptz not null default now()+interval '7 days',
 unique(id,user_id)
);
create index deal_requests_owner_idx on public.deal_requests(user_id,created_at);
create table public.deal_quotes(
 id uuid primary key default gen_random_uuid(),request_id uuid not null,user_id uuid not null,
 seller text not null check(char_length(seller) between 2 and 100), url text not null check(char_length(url) between 8 and 500 and url ~ '^https://'),
 total integer not null check(total between 1 and 800000000),terms text not null check(char_length(terms) between 8 and 800),
 valid_until timestamptz not null, created_at timestamptz not null default now(),
 foreign key(request_id,user_id) references public.deal_requests(id,user_id) on delete cascade,
 unique(request_id,url)
);
create index deal_quotes_owner_idx on public.deal_quotes(user_id,created_at);
alter table public.deal_requests enable row level security;
alter table public.deal_quotes enable row level security;
revoke all on public.deal_requests,public.deal_quotes from public,anon,authenticated;
grant select(id,user_id,goal_ids,brief,private_target,baseline,state,created_at,expires_at),delete on public.deal_requests to authenticated;
grant select on public.deal_quotes to authenticated;
grant select,insert,update,delete on public.deal_requests,public.deal_quotes to service_role;
create policy request_owner_read on public.deal_requests for select to authenticated using((select auth.uid())=user_id);
create policy request_owner_delete on public.deal_requests for delete to authenticated using((select auth.uid())=user_id);
create policy quote_owner_read on public.deal_quotes for select to authenticated using((select auth.uid())=user_id);
create or replace function public.create_deal_request(p_user uuid,p_goals uuid[],p_brief text,p_hash text,p_target integer) returns uuid language plpgsql security invoker set search_path='' as $$
declare n int; known int; reference_total bigint; rid uuid;
begin
 if p_user is null or cardinality(p_goals) not between 1 and 4 or p_brief is null or char_length(trim(p_brief)) not between 8 and 600 or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid_request';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,31415));
 if (select count(*) from public.deal_requests where user_id=p_user and state='open' and expires_at>now())>=3 or (select count(*) from public.deal_requests where user_id=p_user and created_at>now()-interval '24 hours')>=5 then raise exception 'request_limit';end if;
 select count(*) into n from public.intents where id=any(p_goals) and user_id=p_user and state='active' and expires_at>now();
 if n<>cardinality(p_goals) then raise exception 'invalid_goals';end if;
 select count(best),sum(best) into known,reference_total from (select i.id,min(o.price::bigint+o.shipping) as best from public.intents i left join public.confirmed_offers o on o.intent_id=i.id and o.user_id=i.user_id and o.product=i.query and o.requirements=i.requirements and o.checked_at>now()-interval '24 hours' and o.checked_at<=now() where i.id=any(p_goals) and i.user_id=p_user group by i.id) s;
 insert into public.deal_requests(user_id,goal_ids,brief,token_hash,private_target,baseline) values(p_user,p_goals,trim(p_brief),p_hash,p_target,case when known=n then reference_total::int else null end) returning id into rid;
 return rid;
end $$;
create or replace function public.read_deal_request(p_hash text) returns jsonb language sql security invoker set search_path='' as $$
 select jsonb_build_object('brief',brief,'expires_at',expires_at,'item_count',cardinality(goal_ids)) from public.deal_requests where token_hash=p_hash and state='open' and expires_at>now();
$$;
create or replace function public.submit_deal_quote(p_hash text,p_seller text,p_url text,p_total integer,p_terms text,p_valid_until timestamptz) returns uuid language plpgsql security invoker set search_path='' as $$
declare r record;q uuid;
begin
 select id,user_id,expires_at into r from public.deal_requests where token_hash=p_hash and state='open' and expires_at>now() for update;
 if not found then raise exception 'request_unavailable';end if;
 if p_valid_until is null or p_valid_until<=now() or p_valid_until>now()+interval '7 days' then raise exception 'invalid_validity';end if;
 if (select count(*) from public.deal_quotes where request_id=r.id)>=10 then raise exception 'quote_limit';end if;
 insert into public.deal_quotes(request_id,user_id,seller,url,total,terms,valid_until) values(r.id,r.user_id,trim(p_seller),p_url,p_total,trim(p_terms),least(p_valid_until,r.expires_at)) returning id into q;
 return q;
end $$;
create or replace function public.close_deal_request(p_user uuid,p_request uuid) returns boolean language sql security invoker set search_path='' as $$
 with closed as (update public.deal_requests set state='closed' where id=p_request and user_id=p_user returning id) select exists(select 1 from closed);
$$;
revoke all on function public.create_deal_request(uuid,uuid[],text,text,integer),public.read_deal_request(text),public.submit_deal_quote(text,text,text,integer,text,timestamptz),public.close_deal_request(uuid,uuid) from public,anon,authenticated;
grant execute on function public.create_deal_request(uuid,uuid[],text,text,integer),public.read_deal_request(text),public.submit_deal_quote(text,text,text,integer,text,timestamptz),public.close_deal_request(uuid,uuid) to service_role;
create or replace function public.close_linked_deals() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' or new.state<>'active' or new.requirements is distinct from old.requirements or new.query is distinct from old.query then
 update public.deal_requests set state='closed' where user_id=old.user_id and old.id=any(goal_ids) and state='open';
 end if;
 if tg_op='DELETE' then return old;else return new;end if;
end $$;
revoke all on function public.close_linked_deals() from public,anon,authenticated;
create trigger close_linked_deals_after_goal after update or delete on public.intents for each row execute function public.close_linked_deals();