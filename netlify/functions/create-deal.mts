import {createHash,randomBytes} from 'node:crypto';
import {db,json} from '../lib/db.ts';
import {tokenOK,uuidOK,safeText,validBrief,validQuoteUrl,containsContact} from '../../core/create.ts';
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const max=(n:unknown,m:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0&&n<=m;
export default async function(req:Request){
 if(req.method!=='POST')return json({error:'method'},405);
 try{const length=Number(req.headers.get('content-length')||0);if(length>6000)return json({error:'invalid_input'},400);
 const raw=await req.text();if(raw.length>6000)return json({error:'invalid_input'},400);const x=JSON.parse(raw);if(!x||typeof x!=='object')return json({error:'invalid_input'},400);
 const client=db();
 if(x.action==='create'||x.action==='close'){
 const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)return json({error:'unauthenticated'},401);
 const {data:{user},error}=await client.auth.getUser(token);if(error||!user)return json({error:'unauthenticated'},401);
 if(x.action==='close'){if(!uuidOK(x.id))return json({error:'invalid_input'},400);const r=await client.rpc('close_deal_request',{p_user:user.id,p_request:x.id});return r.error||!r.data?json({error:'unavailable'},404):json({ok:true})}
 if(x.consent!==true||!Array.isArray(x.goals)||x.goals.length<1||x.goals.length>4||!x.goals.every(uuidOK)||new Set(x.goals).size!==x.goals.length||!validBrief(x.brief)||!(x.target===null||max(x.target,200000000)))return json({error:'invalid_input'},400);
 const secret=randomBytes(32).toString('base64url');
 const r=await client.rpc('create_deal_request',{p_user:user.id,p_goals:x.goals,p_brief:x.brief,p_hash:hash(secret),p_target:x.target});
 if(r.error)return json({error:r.error.message==='request_limit'?'request_limit':'create_failed'},r.error.message==='request_limit'?429:400);
 return json({id:r.data,token:secret});
 }
 if(!tokenOK(x.token))return json({error:'unavailable'},404);
 const h=hash(x.token);
 if(x.action==='read'){const r=await client.rpc('read_deal_request',{p_hash:h});return r.error||!r.data?json({error:'unavailable'},404):json(r.data)}
 if(x.action!=='quote'||x.consent!==true||!safeText(x.seller,2,100)||containsContact(x.seller)||!validQuoteUrl(x.url)||!max(x.total,800000000)||!safeText(x.terms,8,800)||containsContact(x.terms)||!Number.isSafeInteger(x.days)||x.days<1||x.days>7)return json({error:'invalid_input'},400);
 const r=await client.rpc('submit_deal_quote',{p_hash:h,p_seller:x.seller,p_url:x.url,p_total:x.total,p_terms:x.terms,p_valid_until:new Date(Date.now()+x.days*86400000-1000).toISOString()});
 if(r.error)return json({error:r.error.code==='23505'?'duplicate_quote':r.error.message==='quote_limit'?'quote_limit':'unavailable'},400);
 return json({ok:true});
 }catch{return json({error:'request_failed'},400)}
}
