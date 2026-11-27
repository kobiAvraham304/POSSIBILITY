import {db,json,enabled} from '../lib/db.ts';
import {runResearch} from '../lib/research.ts';
export default async function(req:Request){
 if(req.method!=='POST')return json({error:'method'},405);
 if(!enabled())return json({error:'provider_unconfigured'},503);
 let id:string|null=null;
 try{
 const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)return json({error:'unauthenticated'},401);
 const client=db();const {data:{user},error}=await client.auth.getUser(token);if(error||!user)return json({error:'unauthenticated'},401);
 if(Number(req.headers.get('content-length')||0)>2048)return json({error:'invalid_input'},400);
 const raw=await req.text();if(raw.length>2048)return json({error:'invalid_input'},400);
 let input;try{input=JSON.parse(raw)}catch{return json({error:'invalid_input'},400)}
 const {intent_id,job_id}=input;if(typeof intent_id!=='string'||!/^[0-9a-f-]{36}$/i.test(intent_id))return json({error:'invalid_input'},400);
 if(job_id!==undefined){if(typeof job_id!=='string'||!/^[0-9a-f-]{36}$/i.test(job_id))return json({error:'invalid_input'},400);
 const existing=await client.from('research_jobs').select('id').eq('id',job_id).eq('intent_id',intent_id).eq('user_id',user.id).maybeSingle();if(existing.error||!existing.data)return json({error:'intent_not_eligible'},403);id=existing.data.id;
 }else{const result=await client.rpc('enqueue_research',{p_intent:intent_id,p_user:user.id});if(result.error)return json({error:result.error.message.includes('daily_limit')?'daily_limit':'intent_not_eligible'},result.error.message.includes('daily_limit')?429:403);id=result.data}
 const claim=await client.rpc('claim_research_for_user',{p_job:id,p_user:user.id});if(claim.error)return json({id,error:'claim_failed'},503);
 const job=claim.data?.[0];if(!job){const existing=await client.from('research_jobs').select('status,error_code').eq('id',id).eq('user_id',user.id).single();if(existing.error)return json({error:'intent_not_eligible'},403);return json({id,status:existing.data.status,error:existing.data.error_code},existing.data.status==='running'||existing.data.status==='queued'?202:200)}
 return json(await runResearch(client,job));
 }catch{return json({id,error:'request_failed'},503)}
}
