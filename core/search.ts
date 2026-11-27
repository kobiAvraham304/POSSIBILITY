import {domainPlan,travelDomains,redactSearchText} from './decision.ts';
import {safeUrl} from './value.ts';
import {interpret,rankSource} from './intelligence.ts';
import {inspectSource,queryWithRequirements,retailerDomains,type Inspection} from './trust.ts';
export type Evidence={title:string;url:string;snippet:string;retrieved_at:string;provider:string;price_candidates:number[];inspection?:Inspection};
export interface SearchProvider{search(query:string):Promise<Evidence[]>}
export function priceCandidates(s:string):number[]{const found=new Set<number>();for(const m of s.matchAll(/(?:₪\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)|(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:₪|ש[״"']?ח|ILS))/gi)){const n=Math.round(Number((m[1]||m[2]).replaceAll(',',''))*100);if(Number.isSafeInteger(n)&&n>0&&n<=100000000)found.add(n)}return [...found]}
export const clean=(s:unknown)=>typeof s==='string'?s.replace(/<[^>]*>/g,'').slice(0,1600):'';
export function normalize(results:unknown,now=new Date().toISOString()):Evidence[]{if(!Array.isArray(results))return [];const map=new Map<string,Evidence>();for(const item of results){if(!item||typeof item.url!=='string'||!safeUrl(item.url))continue;const snippet=clean(item.description);map.set(item.url,{url:item.url,title:clean(item.title),snippet,retrieved_at:now,provider:'brave',price_candidates:priceCandidates(snippet)});}return [...map.values()].slice(0,10)}
export class BraveProvider implements SearchProvider{private key:string;private request:typeof fetch;constructor(key:string,request:typeof fetch=fetch){this.key=key;this.request=request}async search(query:string){if(!this.key)throw new Error('provider_unconfigured');const url=new URL('https://api.search.brave.com/res/v1/web/search');url.searchParams.set('q',query.slice(0,300)+' מחיר ישראל');url.searchParams.set('count','10');const r=await this.request(url,{headers:{Accept:'application/json','X-Subscription-Token':this.key},signal:AbortSignal.timeout(12000),redirect:'error'});if(!r.ok)throw new Error('provider_http_'+r.status);const data=await r.json();return normalize(data?.web?.results)}}

// Tavily basic search: one credit, no auto-upgrade, no full-page copies.
export function normalizeTavily(results:unknown,now=new Date().toISOString()):Evidence[]{
 if(!Array.isArray(results))throw new Error('provider_invalid_response');
 const map=new Map<string,Evidence>();
 for(const item of results){if(!item||typeof item.url!=='string'||!safeUrl(item.url))continue;const content=clean(item.content);map.set(item.url,{url:item.url,title:clean(item.title).slice(0,250),snippet:content.slice(0,120),retrieved_at:now,provider:'tavily',price_candidates:priceCandidates(content)});}
 return [...map.values()].slice(0,10);
}
export function missingEvidenceHint(reasons:string[]){const choices=[{re:/דגם|מוצר יחיד/,text:'דגם מדויק מפרט מקט'},{re:/מחיר/,text:'מחיר סופי כולל מעמ'},{re:/משלוח/,text:'דמי משלוח עד הבית'},{re:/מלאי/,text:'זמינות במלאי'},{re:/תנאי/,text:'אחריות יבואן תנאי מימוש'}];const scored=choices.map(c=>({...c,n:reasons.filter(r=>c.re.test(r)).length})).sort((a,b)=>b.n-a.n);return scored[0]?.n?scored[0].text:'מחיר סופי במלאי משלוח'}
export class TavilyProvider implements SearchProvider{
 private key:string;private request:typeof fetch;
 constructor(key:string,request:typeof fetch=fetch){this.key=key;this.request=request}
 async search(query:string,requirements='',budget:number|null=interpret(query).budget,focused=false,resourceDomains:string[]=[],previousReasons:string[]=[]):Promise<Evidence[]>{
 if(!this.key)throw new Error('provider_unconfigured');const r=await this.request('https://api.tavily.com/search',{method:'POST',headers:{Authorization:'Bearer '+this.key,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:domainPlan(query)==='travel'?(redactSearchText(query).slice(0,300)+' '+redactSearchText(requirements)+' מלונות זמינות מחיר תנאי ביטול').slice(0,450):(queryWithRequirements(redactSearchText(query),redactSearchText(requirements))+(focused?' '+missingEvidenceHint(previousReasons):'')).slice(0,450),...(focused?{include_domains:domainPlan(query)==='travel'?travelDomains:resourceDomains.length?resourceDomains.filter(d=>retailerDomains.includes(d)):retailerDomains}:{}),search_depth:'basic',max_results:6,topic:'general',auto_parameters:false,include_answer:false,include_raw_content:'text',include_images:false,safe_search:true}),signal:AbortSignal.timeout(12000),redirect:'error'});if(!r.ok)throw new Error('provider_http_'+r.status);const data=await r.json();const rows=normalizeTavily(data?.results);const rawByUrl=new Map<string,unknown>((data.results as {url:string;raw_content?:unknown}[]).filter(x=>x&&typeof x.url==='string').map(x=>[x.url,x.raw_content]));return rows.map(row=>({...row,inspection:inspectSource(query,requirements,budget,row,rawByUrl.get(row.url))})).sort((a,b)=>Number(b.inspection.conditions_passed===true)-Number(a.inspection.conditions_passed===true)||Number(b.inspection.status==='matched')-Number(a.inspection.status==='matched')||rankSource(query,b).score-rankSource(query,a).score);
 }
}
