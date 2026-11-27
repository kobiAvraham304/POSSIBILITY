import {interpret,rankSource,sourceDomain,tokens} from './intelligence.ts';
import {safeUrl} from './value.ts';
export type Inspection={status:'matched'|'unverified';reason:string;total:number|null;price:number|null;shipping:number|null;requirements:string;budget:number|null;checked_at:string;proof:string[];conditions_passed?:boolean};
export const retailerDomains=['ksp.co.il','ivory.co.il','payngo.co.il','bug.co.il','dynamica.co.il','idigital.co.il','shekem-electric.co.il','traklin.co.il','alm.co.il','lastprice.co.il','wallashops.co.il'];
export function retailer(url:string){const d=sourceDomain(url);return safeUrl(url)&&retailerDomains.some(x=>d===x||d.endsWith('.'+x))}
export function requirementsList(text:string){return text.split(/[;\n]+/).map(s=>s.trim()).filter(Boolean)}
const normalized=(s:string)=>tokens(s).join(' ');
const normReq=(s:string)=>s.trim().replace(/\s+/g,' ');
export function queryWithRequirements(query:string,requirements:string){return (interpret(query).searchQuery+' '+requirementsList(requirements).join(' ')).slice(0,390)}
const currency='(?:₪|ש[״"\u0027]?ח|ILS)';
const number='([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,7})(?:\\.([0-9]{1,2}))?';
const asMoney=(m:RegExpMatchArray)=>Math.round((Number(m[1].replaceAll(',',''))+Number('0.'+(m[2]||'0')))*100);
export function inspectSource(query:string,requirements:string,budget:number|null,source:{title:string;url:string;snippet:string},raw:unknown,now=new Date().toISOString()):Inspection{
 const result:Inspection={status:'unverified',reason:'',total:null,price:null,shipping:null,requirements:normReq(requirements),budget,checked_at:now,proof:[]};
 const reject=(reason:string)=>({...result,reason});
 if(!retailer(source.url))return reject('לא זוהה דף של קמעונאי מוכר');
 if(typeof raw!=='string'||raw.trim().length<30)return reject('תוכן דף המקור לא התקבל');
 const page=raw.slice(0,60000).replace(/\r/g,'');const title=source.title;
 const fit=rankSource(query,{title,snippet:'',url:''});if(fit.level!=='strong'||fit.missing.length)return reject('הדגם המדויק אינו מופיע בכותרת');
 const wanted=interpret(query).specs;
 
 // Reject common conflicting variants rather than trusting partial token overlap.
 if(wanted.includes('pro')&&!wanted.includes('max')&&/(?:pro\s*max|פרו\s*מקס)/i.test(title))return reject('דגם שונה');
 if(!wanted.includes('ultra')&&/ultra|אולטרה/i.test(title)&&/galaxy|גלקסי/i.test(title))return reject('דגם שונה');
 const lines=page.split('\n').map(l=>l.replace(/^[#>*\s]+/,'').replace(/[*_]/g,'').trim()).filter(Boolean);const fields=[...lines];for(let n=0;n<lines.length-1;n++){if(/^(?:מחיר(?: סופי| המוצר)?|price|משלוח(?: עד הבית)?|דמי משלוח|זמינות|סטטוס)\s*[:：]?$/i.test(lines[n])&&lines[n+1].length<90)fields.push(lines[n].replace(/[:：]$/,'')+': '+lines[n+1])}
 const negative=/אזל מהמלאי|לא במלאי|אינו במלאי|לא זמין|out of stock|sold out|משומש|מחודש|refurbished|מתצוגה|מוצר תצוגה/i;
 if(negative.test(title)||lines.some(l=>l.length<160&&/^(?:סטטוס\s*[:：]?\s*)?(?:אזל מהמלאי|לא במלאי|לא זמין|out of stock|sold out)/i.test(l)))return reject('אין מלאי או שהמוצר אינו חדש');
 const stock=fields.find(l=>l.length<=120&&/^(?:זמינות\s*[:：]?\s*|סטטוס\s*[:：]?\s*)?(?:במלאי|זמין במלאי|קיים במלאי|in stock)(?:\s|$|[.!])/i.test(l)&&!negative.test(l));
 
 if(!lines.some(l=>l.length<220&&rankSource(query,{title:l,snippet:'',url:''}).level==='strong'))return reject('לא נמצא דגם תואם בתוכן העמוד');
 if(/(?:כל המוצרים|קטגוריית מוצרים|תוצאות חיפוש|search results)/i.test(title))return reject('לא מדובר בהצעת מוצר יחידה');
 const matches:number[]=[];const proof:string[]=[];
 const re=new RegExp('^(?:מחיר(?: סופי| המוצר| כולל מע[״"\u0027]?מ)?|price)\\s*[:：]?\\s*'+number+'\\s*'+currency+'\\s*$','i');
 const re2=new RegExp('^(?:מחיר(?: סופי| המוצר)?|price)\\s*[:：]?\\s*'+currency+'\\s*'+number+'\\s*$','i');
 for(const line of fields){const l=line.replace(/[*_]/g,'').trim();if(l.length>100||/תשלומ|לחודש|מקדמה|חיסכון|אילת|לפני|החל מ|הנחה|deposit|monthly/i.test(l))continue;const m=l.match(re)||l.match(re2);if(m){const price=asMoney(m);if(price>0&&price<=100000000){matches.push(price);proof.push(l.slice(0,100))}}}
 const unique=[...new Set(matches)];if(unique.length!==1)return reject('לא נמצא מחיר מוצר יחיד ומפורש');
 const price=unique[0];result.price=price;
 const ship=fields.find(l=>l.length<100&&/^(?:משלוח(?: עד הבית)?\s*[:：]?\s*(?:חינם|ללא עלות)|free shipping)\s*[.!]?$/i.test(l.replace(/[*_]/g,'').trim()));
 const shipRe=new RegExp('^(?:משלוח(?: עד הבית)?|דמי משלוח)\\s*[:：]?\\s*'+number+'\\s*'+currency+'\\s*$','i');
 const shippingValues=[...new Set(fields.map(l=>l.replace(/[*_]/g,'').trim().match(shipRe)).filter((m):m is RegExpMatchArray=>!!m).map(asMoney))];
 if((!ship&&shippingValues.length!==1)||(ship&&shippingValues.some(n=>n!==0)))return reject('עלות משלוח אינה ברורה');
 const shipping=ship?0:shippingValues[0];const total=price+shipping;result.shipping=shipping;result.total=total;if(!stock)return reject('לא נמצא אישור מלאי מפורש');

 const reqProof:string[]=[];if(requirementsList(requirements).length>8)return reject('יותר מדי תנאים לבדיקה אוטומטית');
 for(const req of requirementsList(requirements)){
  const reqNorm=normalized(req);if(!reqNorm||/^(?:לא|בלי|ללא|רק לא|no|not|without)\s/i.test(reqNorm))return reject('תנאי שלילי דורש אימות מפורש');
  const line=lines.find(l=>l.length<=180&&(' '+normalized(l)+' ').includes(' '+reqNorm+' ')&&!/(?:לא|אין|אינו|אינה|ללא|not|without|except|מלבד)\s/i.test(l));
  if(!line)return reject('תנאי שלא נמצא במפורש: '+req);
  reqProof.push(line.slice(0,100));
 }
 result.conditions_passed=true;result.reason='דגם, מלאי, מחיר, משלוח ותנאים נמצאו בתוכן המקור';result.proof=[...new Set([proof[0],stock.slice(0,100),ship?.slice(0,100)||fields.find(l=>shipRe.test(l))?.slice(0,100)||'',...reqProof])].slice(0,10);
 if(budget!==null&&total>budget){result.reason='חורג מהתקציב כולל משלוח';return result;}result.status='matched';return result;
}
export function bestInspected<T extends {url:string;inspection?:Inspection|null}>(rows:T[],requirements:string,budget:number|null,now=Date.now()){
 return rows.filter(r=>{const i=r.inspection;return !!i&&i.status==='matched'&&retailer(r.url)&&i.requirements===normReq(requirements)&&i.budget===budget&&i.total!==null&&i.total>0&&(budget===null||i.total<=budget)&&Number.isFinite(Date.parse(i.checked_at))&&Date.parse(i.checked_at)<=now&&now-Date.parse(i.checked_at)<86400000}).sort((a,b)=>a.inspection!.total!-b.inspection!.total!);
}
