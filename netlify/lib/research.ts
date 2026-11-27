import {db,env} from './db.ts';
import {TavilyProvider} from '../../core/search.ts';
type Job={job_id:string;intent_id:string;user_id:string;query:string};
export async function runResearch(client:ReturnType<typeof db>,job:Job){
 let evidence:unknown[]=[];let status='done',error:string|null=null;
 try{evidence=await new TavilyProvider(env('TAVILY_API_KEY')).search(job.query)}
 catch(e){status='failed';error=e instanceof Error&&/^provider_(http_\d+|unconfigured|invalid_response)$/.test(e.message)?e.message:e instanceof Error&&e.name==='TimeoutError'?'provider_timeout':'provider_failed'}
 const finish=await client.rpc('finish_research',{p_job:job.job_id,p_status:status,p_error:error,p_count:1,p_evidence:evidence});
 if(finish.error)throw new Error('finish_failed');
 const saved=await client.from('research_jobs').select('status,error_code').eq('id',job.job_id).single();
 if(saved.error)throw new Error('status_failed');
 return {id:job.job_id,status:saved.data.status,error:saved.data.error_code,source_count:saved.data.status==='done'?evidence.length:0};
}
