alter table public.intents add column requirements text not null default '' check(char_length(requirements)<=240);
grant insert(requirements),update(requirements) on public.intents to authenticated;
alter table public.evidence add column inspection jsonb check(inspection is null or (jsonb_typeof(inspection)='object' and octet_length(inspection::text)<=8000));
create or replace function public.finish_research(p_job uuid,p_status text,p_error text,p_count integer,p_evidence jsonb) returns void language plpgsql set search_path='' as $$
declare j public.research_jobs%rowtype; previous_job uuid; changed boolean;
begin
 select * into j from public.research_jobs where id=p_job and status='running' for update;if not found then return;end if;
 if not exists(select 1 from public.intents where id=j.intent_id and state='active' and consent and expires_at>now()) then p_status:='cancelled';end if;
 if p_status='done' then
 select id into previous_job from public.research_jobs where intent_id=j.intent_id and id<>j.id and status='done' order by finished_at desc nulls last,id desc limit 1;
 insert into public.evidence(job_id,intent_id,user_id,title,url,snippet,provider,retrieved_at,price_candidates,inspection)
 select j.id,j.intent_id,j.user_id,e.title,e.url,e.snippet,e.provider,e.retrieved_at,e.price_candidates,e.inspection
 from jsonb_to_recordset(p_evidence) as e(title text,url text,snippet text,provider text,retrieved_at timestamptz,price_candidates integer[],inspection jsonb) on conflict do nothing;
 select exists(select 1 from public.evidence e where e.job_id=j.id and e.inspection->>'status'='matched' and not exists(select 1 from public.evidence prev where prev.job_id=previous_job and prev.url=e.url and prev.inspection->>'status'='matched' and prev.inspection->>'total'=e.inspection->>'total')) into changed;
 if changed then insert into public.notifications(user_id,job_id,message) values(j.user_id,j.id,'נמצאה הצעה חדשה שעברה את בדיקות המקור') on conflict do nothing;end if;
 end if;
 update public.research_jobs set status=p_status,error_code=p_error,request_count=p_count,finished_at=clock_timestamp() where id=j.id;
end $$;
revoke all on function public.finish_research(uuid,text,text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.finish_research(uuid,text,text,integer,jsonb) to service_role;