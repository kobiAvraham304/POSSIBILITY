create index evidence_job_fk on public.evidence(job_id,intent_id,user_id);
create index outcomes_intent_fk on public.outcomes(intent_id,user_id);
create index jobs_intent_fk on public.research_jobs(intent_id,user_id);
