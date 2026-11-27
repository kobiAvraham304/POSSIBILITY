import {voucherTargets} from '../../core/resource-plan.ts';
import {db,env} from './db.ts';
import {TavilyProvider} from '../../core/search.ts';
type Job={job_id:string;intent_id:string;user_id:string;query:string};
export async function runResearch(client:ReturnType<typeof db>,job:Job){
 let evidence:unknown[]=[];let requests=0;let status='done',error:string|null=null;
 try{const goal=await client.from('intents').select('requirements,budget,state,consent,expires_at').eq('id',job.intent_id).eq('user_id',job.user_id).single();if(goal.error)throw new Error('goal_read_failed');if(!goal.data.consent||goal.data.state!=='active'||Date.parse(goal.data.expires_at)<=Date.now()){status='cancelled'}else{const provider=new TavilyProvider(env('TAVILY_API_KEY'));const assets=await client.from('personal_assets').select('id,merchant,eligible_merchants,face,cost,terms_url,expires_at').eq('user_id',job.user_id).gt('expires_at',new Date().toISOString()).limit(40);const resourceDomains=[...new Set(voucherTargets(assets.data||[]).flatMap(a=>a.domains))].slice(0,8);requests=2;const runs=await Promise.allSettled([provider.search(job.query,goal.data.requirements||'',goal.data.budget),provider.search(job.query,goal.data.requirements||'',goal.data.budget,true,resourceDomains)]);const ok=runs.filter(r=>r.status==='fulfilled');if(!ok.length)throw (runs[0] as PromiseRejectedResult).reason;const merged=new Map<string,import('../../core/search.ts').Evidence>();for(const r of ok){if(r.status!=='fulfilled')continue;for(const row of r.value){const old=merged.get(row.url);if(!old||(old.inspection?.status!=='matched'&&row.inspection?.status==='matched'))merged.set(row.url,row)}}evidence=[...merged.values()].sort((a,b)=>Number(b.inspection?.status==='matched')-Number(a.inspection?.status==='matched')).slice(0,12)}}
 catch(e){status='failed';error=e instanceof Error&&/^provider_(http_\d+|unconfigured|invalid_response)$/.test(e.message)?e.message:e instanceof Error&&e.name==='TimeoutError'?'provider_timeout':'provider_failed'}
 const finish=await client.rpc('finish_research',{p_job:job.job_id,p_status:status,p_error:error,p_count:requests,p_evidence:evidence});
 if(finish.error)throw new Error('finish_failed');
 const saved=await client.from('research_jobs').select('status,error_code').eq('id',job.job_id).single();
 if(saved.error)throw new Error('status_failed');
 return {id:job.job_id,status:saved.data.status,error:saved.data.error_code,source_count:saved.data.status==='done'?evidence.length:0};
}
