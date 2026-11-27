create table public.unlock_signals (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null,
 intent_id uuid not null,
 job_id uuid not null,
 source_id uuid not null references public.evidence(id) on delete cascade,
 asset_id uuid not null,
 fingerprint text not null check(char_length(fingerprint)=32),
 net integer not null check(net>0),
 delta integer not null check(delta>0),
 created_at timestamptz not null default now(),
 foreign key(job_id,intent_id,user_id) references public.research_jobs(id,intent_id,user_id) on delete cascade,
 foreign key(asset_id,user_id) references public.personal_assets(id,user_id) on delete cascade,
 unique(intent_id,fingerprint)
);
create index unlock_signals_job_idx on public.unlock_signals(job_id,intent_id,user_id);
create index unlock_signals_asset_idx on public.unlock_signals(asset_id,user_id);
create index unlock_signals_source_idx on public.unlock_signals(source_id);
alter table public.unlock_signals enable row level security;
revoke all on public.unlock_signals from public,anon,authenticated;
grant select,insert,delete on public.unlock_signals to service_role;
create or replace function public.record_unlock_signal(p_job uuid,p_source uuid,p_asset uuid,p_net integer,p_delta integer) returns boolean language plpgsql security invoker set search_path='' as $$
declare j record; e record; a record; baseline integer; fingerprint text; inserted uuid;
begin
 select j0.id,j0.intent_id,j0.user_id,i.requirements,i.budget,i.target_price into j
 from public.research_jobs j0 join public.intents i on i.id=j0.intent_id and i.user_id=j0.user_id
 where j0.id=p_job and j0.status='done' and i.state='active' and i.watch and i.consent and i.expires_at>now()
 and not exists(select 1 from public.research_jobs newer where newer.intent_id=i.id and newer.created_at>j0.created_at);
 if not found then return false;end if;
 select * into e from public.evidence where id=p_source and job_id=p_job and user_id=j.user_id and intent_id=j.intent_id
 and (inspection->>'status'='matched' or inspection->>'conditions_passed'='true')
 and inspection->>'requirements'=regexp_replace(trim(j.requirements),'\s+',' ','g')
 and (inspection->>'budget')::numeric is not distinct from j.budget::numeric
 and retrieved_at>now()-interval '24 hours';
 if not found then return false;end if;
 select * into a from public.personal_assets where id=p_asset and user_id=j.user_id and expires_at>now() and face>cost and cost>=0;
 if not found then return false;end if;
 select min((x.inspection->>'total')::integer) into baseline from public.evidence x where x.job_id=p_job
 and (x.inspection->>'status'='matched' or x.inspection->>'conditions_passed'='true')
 and x.inspection->>'requirements'=regexp_replace(trim(j.requirements),'\s+',' ','g')
 and (x.inspection->>'budget')::numeric is not distinct from j.budget::numeric
 and x.retrieved_at>now()-interval '24 hours';
 if baseline is null or p_net<=0 or p_delta<=0 or a.face>(e.inspection->>'price')::integer
 or p_net is distinct from ((e.inspection->>'total')::integer-a.face+a.cost)
 or p_delta is distinct from (baseline-p_net)
 or (j.budget is not null and p_net>j.budget)
 or (j.target_price is not null and p_net>j.target_price) then return false;end if;
 fingerprint:=md5(e.url||':'||a.id::text||':'||p_net::text||':'||p_delta::text||':'||j.requirements);
 insert into public.unlock_signals(user_id,intent_id,job_id,source_id,asset_id,fingerprint,net,delta)
 values(j.user_id,j.intent_id,j.id,e.id,a.id,fingerprint,p_net,p_delta) on conflict(intent_id,fingerprint) do nothing returning id into inserted;
 if inserted is null then return false;end if;
 insert into public.notifications(user_id,job_id,message) values(j.user_id,j.id,'נמצא שילוב אפשרי עם משאב אישי. נדרש לאמת את תנאי המימוש.') on conflict(job_id) do nothing;
 return true;
end $$;
revoke all on function public.record_unlock_signal(uuid,uuid,uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.record_unlock_signal(uuid,uuid,uuid,integer,integer) to service_role;