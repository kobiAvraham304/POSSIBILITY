create or replace function public.claim_research_for_user(p_job uuid,p_user uuid)
returns table(job_id uuid,intent_id uuid,user_id uuid,query text)
language sql security invoker set search_path='' as $$
 with picked as (
 select j.id from public.research_jobs j join public.intents i on i.id=j.intent_id and i.user_id=j.user_id
 where j.id=p_job and j.user_id=p_user and j.status='queued' and i.state='active' and i.consent and i.expires_at>now()
 for update of j skip locked
 ), claimed as (
 update public.research_jobs j set status='running',started_at=clock_timestamp(),attempts=j.attempts+1 from picked where j.id=picked.id returning j.*
 )
 select c.id,c.intent_id,c.user_id,i.query from claimed c join public.intents i on i.id=c.intent_id;
$$;
revoke all on function public.claim_research_for_user(uuid,uuid) from public,anon,authenticated;
grant execute on function public.claim_research_for_user(uuid,uuid) to service_role;