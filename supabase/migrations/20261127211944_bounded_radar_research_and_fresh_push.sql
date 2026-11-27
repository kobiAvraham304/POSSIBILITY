create or replace function public.enqueue_research(p_intent uuid,p_user uuid) returns uuid language plpgsql set search_path='' as $$
declare jid uuid;begin
 perform pg_advisory_xact_lock(48151623);
 if not exists(select 1 from public.intents where id=p_intent and user_id=p_user and consent and state='active' and expires_at>now()) then raise exception 'intent_not_eligible';end if;
 select id into jid from public.research_jobs where intent_id=p_intent and status in ('queued','running');if jid is not null then return jid;end if;
 if (select count(*) from public.research_budget where user_id=p_user and created_at>now()-interval '24 hours')>=3 or (select count(*) from public.research_budget where created_at>now()-interval '24 hours')>=15 or (select count(*) from public.research_budget where created_at>now()-interval '31 days')>=450 then raise exception 'daily_limit';end if;
 insert into public.research_budget(user_id) values(p_user);insert into public.research_jobs(intent_id,user_id) values(p_intent,p_user) returning id into jid;return jid;
end $$;
revoke all on function public.enqueue_research(uuid,uuid) from public,anon,authenticated;
grant execute on function public.enqueue_research(uuid,uuid) to service_role;
create or replace function public.claim_push_deliveries() returns table(notification_id uuid,subscription_id uuid,endpoint text,p256dh text,auth_key text) language sql security invoker set search_path='' as $$
 with candidates as(select n.id as nid,s.id as sid from public.notifications n join public.push_subscriptions s on s.user_id=n.user_id and n.created_at>=s.created_at join public.research_jobs j on j.id=n.job_id join public.intents i on i.id=j.intent_id and i.user_id=n.user_id where n.created_at>now()-interval '24 hours' and i.state='active' and i.consent and i.expires_at>now() and not exists(select 1 from public.push_deliveries d where d.notification_id=n.id and d.subscription_id=s.id) and exists(select 1 from public.evidence e where e.job_id=j.id and e.inspection->>'status'='matched' and e.inspection->>'requirements'=regexp_replace(trim(i.requirements),'\s+',' ','g') and (e.inspection->>'budget')::numeric is not distinct from i.budget::numeric and (i.target_price is null or (e.inspection->>'total')::numeric<=i.target_price)) order by n.created_at limit 8),
 claimed as(insert into public.push_deliveries(notification_id,subscription_id) select nid,sid from candidates on conflict do nothing returning push_deliveries.notification_id,push_deliveries.subscription_id)
 select c.notification_id,c.subscription_id,s.endpoint,s.p256dh,s.auth_key from claimed c join public.push_subscriptions s on s.id=c.subscription_id;
$$;
revoke all on function public.claim_push_deliveries() from public,anon,authenticated;
grant execute on function public.claim_push_deliveries() to service_role;