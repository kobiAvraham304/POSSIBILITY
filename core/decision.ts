import {rankSource,sourceDomain} from './intelligence.ts';
import {safeUrl} from './value.ts';
import type {Inspection} from './trust.ts';
export function domainPlan(query:string){return /מלונ|מלון|חופש[הת]|נופש|טיס[הת]|hotel|flight|vacation|booking|בודפשט|אילת.*לילה/i.test(query)?'travel':/החזר מס|תיאום מס|זכויות|זכאות|מענק|הכשרה מקצועית|קורס מקצועי|מחפש עבודה|חיפוש עבודה|משרה|הכנסה נוספת|מלגה|התנדבות|פעילות לילדים|אירועים|tax refund|job|scholarship/i.test(query)?'general':'retail'}
export function redactSearchText(value:string){return value.replace(/https?:\/\/\S+/gi,' ').replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,' ').replace(/(?:\+972[- ]?|0)5\d[- ]?\d{3}[- ]?\d{4}/g,' ').replace(/\s+/g,' ').trim()}
export const officialDomains=['gov.il','btl.gov.il','boi.org.il','kamakama.gov.il','kolzchut.org.il'];
export const travelDomains=['booking.com','agoda.com','danhotels.co.il','issta.co.il','hotels.co.il','kayak.com'];
type Row={id:string;title:string;url:string;snippet:string;inspection?:Inspection|null};
export function nextSteps(query:string,rows:Row[]){
 const travel=domainPlan(query)==='travel';
 const relevant=rows.filter(r=>safeUrl(r.url)).map(r=>({r,score:rankSource(query,r).score})).filter(x=>x.score>=25||travel&&travelDomains.some(d=>sourceDomain(x.r.url)===d||sourceDomain(x.r.url).endsWith('.'+d))).sort((a,b)=>b.score-a.score);
 const seen=new Set<string>();return relevant.filter(x=>{const d=sourceDomain(x.r.url);if(seen.has(d))return false;seen.add(d);return true}).slice(0,3).map(({r})=>({id:r.id,title:r.title,url:r.url,domain:sourceDomain(r.url),reason:travel?'בדיקת זמינות ומחיר לפי תאריכים והרכב':r.inspection?.reason||'טרם אומת המקור'}))
}
export function observedDelta<T extends {url:string;title:string;inspection?:Inspection|null}>(rows:T[]){
 const first=rows[0];if(!first?.inspection?.total)return null;
 const alternate=rows.find(r=>r.inspection?.total&&sourceDomain(r.url)!==sourceDomain(first.url)&&r.inspection.total>first.inspection!.total!);
 if(!alternate?.inspection?.total)return null;
 return {best:first,alternative:alternate,difference:alternate.inspection.total-first.inspection.total};
}
