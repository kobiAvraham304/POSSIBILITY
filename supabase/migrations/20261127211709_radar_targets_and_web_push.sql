alter table public.intents add column target_price integer check(target_price between 1 and 100000000);
grant insert(target_price),update(target_price) on public.intents to authenticated;
create table public.push_config(id integer primary key check(id=1),public_key text not null,private_key text not null);
create table public.push_subscriptions(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,endpoint text not null unique check(char_length(endpoint)<=2048),p256dh text not null check(char_length(p256dh)<=200),auth_key text not null check(char_length(auth_key)<=100),created_at timestamptz not null default now(),last_test_at timestamptz);
create index push_subscriptions_owner_idx on public.push_subscriptions(user_id);
create table public.push_deliveries(notification_id uuid not null references public.notifications(id) on delete cascade,subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,status text not null default 'claimed' check(status in ('claimed','sent','failed')),claimed_at timestamptz not null default now(),primary key(notification_id,subscription_id));
create index push_deliveries_subscription_idx on public.push_deliveries(subscription_id);
alter table public.push_config enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.push_deliveries enable row level security;
revoke all on public.push_config,public.push_subscriptions,public.push_deliveries from public,anon,authenticated;
grant select,insert,update,delete on public.push_config,public.push_subscriptions,public.push_deliveries to service_role;
create or replace function public.claim_push_deliveries() returns table(notification_id uuid,subscription_id uuid,endpoint text,p256dh text,auth_key text) language sql security invoker set search_path='' as $$
 with candidates as(select n.id as nid,s.id as sid from public.notifications n join public.push_subscriptions s on s.user_id=n.user_id and n.created_at>=s.created_at join public.research_jobs j on j.id=n.job_id join public.intents i on i.id=j.intent_id and i.user_id=n.user_id where n.created_at>now()-interval '24 hours' and i.state='active' and i.consent and i.expires_at>now() and not exists(select 1 from public.push_deliveries d where d.notification_id=n.id and d.subscription_id=s.id) and exists(select 1 from public.evidence e where e.job_id=j.id and e.inspection->>'status'='matched' and (i.target_price is null or (e.inspection->>'total')::numeric<=i.target_price)) order by n.created_at limit 8),
 claimed as(insert into public.push_deliveries(notification_id,subscription_id) select nid,sid from candidates on conflict do nothing returning push_deliveries.notification_id,push_deliveries.subscription_id)
 select c.notification_id,c.subscription_id,s.endpoint,s.p256dh,s.auth_key from claimed c join public.push_subscriptions s on s.id=c.subscription_id;
$$;
revoke all on function public.claim_push_deliveries() from public,anon,authenticated;
grant execute on function public.claim_push_deliveries() to service_role;