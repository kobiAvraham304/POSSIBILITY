create table public.deal_request_budget(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,created_at timestamptz not null default now());
create index deal_request_budget_owner_idx on public.deal_request_budget(user_id,created_at);
alter table public.deal_request_budget enable row level security;
revoke all on public.deal_request_budget from public,anon,authenticated;
grant select,insert,delete on public.deal_request_budget to service_role;
CREATE OR REPLACE FUNCTION public.create_deal_request(p_user uuid, p_goals uuid[], p_brief text, p_hash text, p_target integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n int; known int; reference_total bigint; rid uuid;
begin
 if p_user is null or coalesce(cardinality(p_goals),0) not between 1 and 4 or p_brief is null or char_length(trim(p_brief)) not between 8 and 600 or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid_request';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,31415));
 if (select count(*) from public.deal_requests where user_id=p_user and state='open' and expires_at>now())>=3 or (select count(*) from public.deal_request_budget where user_id=p_user and created_at>now()-interval '24 hours')>=5 then raise exception 'request_limit';end if;
 select count(*) into n from public.intents where id=any(p_goals) and user_id=p_user and state='active' and expires_at>now();
 if n<>cardinality(p_goals) then raise exception 'invalid_goals';end if;
 select count(best),sum(best) into known,reference_total from (select i.id,min(o.price::bigint+o.shipping) as best from public.intents i left join public.confirmed_offers o on o.intent_id=i.id and o.user_id=i.user_id and o.product=i.query and o.requirements=i.requirements and o.checked_at>now()-interval '24 hours' and o.checked_at<=now() where i.id=any(p_goals) and i.user_id=p_user group by i.id) s;
 insert into public.deal_requests(user_id,goal_ids,brief,token_hash,private_target,baseline) values(p_user,p_goals,trim(p_brief),p_hash,p_target,case when known=n then reference_total::int else null end) returning id into rid;
 insert into public.deal_request_budget(user_id) values(p_user);
 return rid;
end $function$
;
CREATE OR REPLACE FUNCTION public.read_deal_request(p_hash text)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$
 select jsonb_build_object('brief',brief,'expires_at',expires_at,'item_count',cardinality(goal_ids)) from public.deal_requests r where token_hash=p_hash and state='open' and expires_at>now() and cardinality(r.goal_ids)=(select count(*) from public.intents i where i.id=any(r.goal_ids) and i.user_id=r.user_id and i.state='active' and i.expires_at>now());
$function$
;
CREATE OR REPLACE FUNCTION public.submit_deal_quote(p_hash text, p_seller text, p_url text, p_total integer, p_terms text, p_valid_until timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r record;q uuid;
begin
 select id,user_id,expires_at into r from public.deal_requests d where token_hash=p_hash and state='open' and expires_at>now() and cardinality(d.goal_ids)=(select count(*) from public.intents i where i.id=any(d.goal_ids) and i.user_id=d.user_id and i.state='active' and i.expires_at>now()) for update;
 if not found then raise exception 'request_unavailable';end if;
 if p_valid_until is null or p_valid_until<=now() or p_valid_until>now()+interval '7 days' then raise exception 'invalid_validity';end if;
 if (select count(*) from public.deal_quotes where request_id=r.id)>=10 then raise exception 'quote_limit';end if;
 insert into public.deal_quotes(request_id,user_id,seller,url,total,terms,valid_until) values(r.id,r.user_id,trim(p_seller),p_url,p_total,trim(p_terms),least(p_valid_until,r.expires_at)) returning id into q;
 return q;
end $function$
;
