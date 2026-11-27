// Deterministic local intent interpretation and evidence-based opportunities.
// All monetary values are agorot; all source prices remain unverified.
export type Goal={id:string;query:string;budget:number|null;state:string;watch:boolean;consent:boolean;expires_at:string};
export type Run={id:string;intent_id:string;status:string;created_at:string};
export type Source={id:string;intent_id:string;job_id:string;title:string;url:string;snippet:string;price_candidates:number[];retrieved_at:string};
export type Resource={id:string;merchant:string;face:number;cost:number;terms_url:string;expires_at:string};
const stop=new Set('אני אנחנו רוצה רוצים מחפש מחפשת מחפשים לקנות לרכוש למצוא צריך צריכה תמצא תמצאי תן לי בשביל עבור של את עם או הכי טוב טובה מומלץ מומלצת משתלם משתלמת זול זולה במחיר מחיר בישראל ישראל עד בתקציב תקציב לא יותר פחות שיהיה שיהיו משהו please find me want buy looking for a an the in israel best cheap price under budget'.split(' '));
export function tokens(s:string){return s.toLowerCase().normalize('NFKC').replace(/[\u0591-\u05c7]/g,'').match(/[\p{L}\p{N}]+/gu)||[]}
const alias:Record<string,string>={'אייפון':'iphone','איפון':'iphone','אפל':'apple','סמסונג':'samsung','גלקסי':'galaxy','שיאומי':'xiaomi','דרימי':'dreame','רובורוק':'roborock','דייסון':'dyson','פרו':'pro','מקס':'max','אולטרה':'ultra','פלוס':'plus','גיגה':'gb','ג׳יגה':'gb','גיגהבייט':'gb','סוני':'sony','פלייסטיישן':'playstation','נינטנדו':'nintendo'};
const normalized=(s:string)=>tokens(s).map(t=>alias[t]||t);
export function interpret(input:string){
 const raw=input.trim().slice(0,300);
 const amount=raw.match(/(?:עד|תקציב(?: של)?|לא יותר מ[- ]?|מקסימום|under|budget(?: of)?|up to)\s*[:₪ ]*([\d,]+(?:\.\d{1,2})?)\s*(אלף|k)?\s*(?:₪|ש[״"'׳]?ח|שקל(?:ים)?|nis|ils)?/i);
 const n=amount?Number(amount[1].replaceAll(',',''))*(amount[2]?1000:1)*100:0;
 const budget=Number.isSafeInteger(n)&&n>0&&n<=100000000?n:null;
 let cleaned=amount&&budget?raw.replace(amount[0],' '):raw;
 cleaned=cleaned.replace(/\b(?:https?:\/\/\S+|[\w.+-]+@[\w.-]+\.[a-z]{2,})\b/gi,' ').replace(/\b05\d[- ]?\d{7}\b/g,' ');
 const words=normalized(cleaned).filter(t=>!stop.has(t)&&!['שקל','שקלים','nis','ils'].includes(t));
 const product=words.join(' ').trim();
 const category=/\b(?:iphone|galaxy|smartphone|טלפון|סמארטפון)\b|אייפון|גלקסי|טלפון/i.test(product)?'טלפונים':/שואב|roborock|dreame|dyson/i.test(product)?'שואבי אבק':/מחשב|laptop|macbook/i.test(product)?'מחשבים':/טלוויזיה|\btv\b|oled/i.test(product)?'טלוויזיות':/מקרר|מכונת כביסה|מדיח/i.test(product)?'מוצרי חשמל':'קנייה מתוכננת';
 const specs=words.filter(t=>/\d/.test(t)||['pro','max','ultra','plus','gb','tb','חדש','משומש'].includes(t));
 const uncertain=words.length<2&&!specs.length;
 return {product:product||raw,budget,category,specs,uncertain,searchQuery:(product||raw).slice(0,220)+' מחיר השוואת מחירים ישראל'};
}
export function rankSource(query:string,source:Pick<Source,'title'|'snippet'|'url'>){
 const goal=interpret(query);const wanted=[...new Set(normalized(goal.product).filter(t=>!stop.has(t)))];
 const found=new Set(normalized(source.title+' '+source.snippet+' '+source.url.replace(/%20|[-_]/g,' ')));
 const hits=wanted.filter(t=>found.has(t));const specs=goal.specs.filter(t=>found.has(t));const missing=goal.specs.filter(t=>!found.has(t));
 const coverage=wanted.length?hits.length/wanted.length:0;
 const exact=goal.specs.length?specs.length/goal.specs.length:coverage;
 const score=Math.round(100*(coverage*.7+exact*.3));
 return {score,missing,level:score>=70&&!missing.length?'strong':score>=35?'possible':'weak'};
}
export function sourceDomain(url:string){try{return new URL(url).hostname.toLowerCase().replace(/^www\./,'')}catch{return ''}}
const merchants:Record<string,string[]>={'ksp':['ksp.co.il','ksp'],'אייבורי':['ivory.co.il','ivory'],'ivory':['ivory.co.il','אייבורי'],'מחסני חשמל':['payngo.co.il','מחסני חשמל'],'שקם אלקטריק':['shekem-electric.co.il'],'באג':['bug.co.il','bug'],'bug':['bug.co.il','באג'],'דינמיקה':['dynamica.co.il'],'איידיגיטל':['idigital.co.il'],'idigital':['idigital.co.il','איידיגיטל'],'טרקלין חשמל':['traklin.co.il'],'אלמ':['alm.co.il'],'א.ל.מ':['alm.co.il']};
export function merchantMatch(merchant:string,url:string){const d=sourceDomain(url);if(!d)return false;const m=merchant.trim().toLowerCase().replace(/^www\./,'');const names=[m,...(merchants[m]||[])];return names.some(a=>a.includes('.')&&(d===a||d.endsWith('.'+a)));}
export type Opportunity={id:string;goalId?:string;kind:'voucher'|'budget'|'change'|'watch'|'expiry'|'verify';title:string;detail:string;priority:number;amount?:number;sourceId?:string;assetId?:string};
function validPrices(s:Source){return (s.price_candidates||[]).filter(n=>Number.isSafeInteger(n)&&n>0&&n<=100000000)}
export function analyze(goal:Goal,runs:Run[],all:Source[],assets:Resource[],now=Date.now()){
 const completed=runs.filter(j=>j.intent_id===goal.id&&j.status==='done').sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
 const latest=completed[0],previous=completed[1];
 const current=all.filter(e=>e.job_id===latest?.id).map(e=>({source:e,match:rankSource(goal.query,e),prices:validPrices(e)})).sort((a,b)=>b.match.score-a.match.score||Number(b.prices.length>0)-Number(a.prices.length>0));
 const usable=current.filter(x=>x.match.level!=='weak'&&!x.match.missing.length&&now-Date.parse(x.source.retrieved_at)<=86400000);
 const live=assets.filter(a=>Date.parse(a.expires_at)>now&&a.face>a.cost&&a.cost>=0);
 const budget=goal.budget??interpret(goal.query).budget;
 const out:Opportunity[]=[];const push=(o:Omit<Opportunity,'goalId'>)=>out.push({...o,goalId:goal.id});
 for(const a of live){const matches=usable.filter(x=>merchantMatch(a.merchant,x.source.url)&&x.prices.some(p=>p>=a.face));if(matches.length){const best=matches.sort((x,y)=>x.prices[0]-y.prices[0])[0];push({id:goal.id+'-voucher-'+a.id,kind:'voucher',title:'ייתכן שכדאי לשלב שובר של '+a.merchant,detail:'נמצא מקור מאותו בית עסק. יש לאמת דגם, מחיר ותנאי מימוש; הערך המותנה הוא שווי השובר פחות עלותו, לא חיסכון מובטח.',priority:90,amount:a.face-a.cost,sourceId:best.source.id,assetId:a.id})}}
 if(budget){const inside=usable.filter(x=>x.prices.some(p=>p<=budget));if(inside.length)push({id:goal.id+'-budget',kind:'budget',title:'נמצאו כיוונים במסגרת התקציב',detail:inside.length+' מקורות תואמים יחסית כוללים אזכור מחיר בטווח. יש לבדוק מחיר סופי ומשלוח.',priority:75,sourceId:inside[0].source.id});else if(current.length)push({id:goal.id+'-verify',kind:'verify',title:'עדיין אין מחיר מתאים שאפשר להסתמך עליו',detail:'נדרש אימות דגם ומחיר או חיפוש ממוקד נוסף. לא נציג חיסכון לא מבוסס.',priority:45});}
 if(previous&&latest){const old=all.filter(e=>e.job_id===previous.id);for(const x of usable){const p=old.find(e=>e.url===x.source.url);if(!p||validPrices(p).length!==1||x.prices.length!==1)continue;const before=validPrices(p)[0],after=x.prices[0];if(after<before)push({id:goal.id+'-change-'+x.source.id,kind:'change',title:'אזכור מחיר ירד במקור שנבדק שוב',detail:'אותו קישור הזכיר מחיר נמוך יותר; ייתכן שמדובר בתנאים שונים. יש לאמת באתר.',priority:85,amount:before-after,sourceId:x.source.id});}}
 if(!goal.watch&&goal.consent&&goal.state==='active'&&Date.parse(goal.expires_at)>now)push({id:goal.id+'-watch',kind:'watch',title:'אפשר לתת למערכת להמשיך לבדוק עבורך',detail:'הפעל מעקב יומי עד מועד התפוגה של הרצון. עדכונים יופיעו כשיימצאו מקורות או אזכורי מחיר חדשים.',priority:25});
 if(current.length&&!out.some(o=>o.kind==='voucher'||o.kind==='budget'||o.kind==='change'))push({id:goal.id+'-source',kind:'verify',title:'השלב הבא: אימות ההצעה',detail:'בדוק את המקור המתאים ביותר, ואז השווה מחיר סופי מול שוברים זכאים. לא כל אזכור הוא מחיר המוצר.',priority:35,sourceId:current[0].source.id});
 // Only single-amount, strongly text-matched, fresh sources enter the scenario.
 const comparable=usable.filter(x=>x.match.level==='strong'&&x.prices.length===1).sort((a,b)=>a.prices[0]-b.prices[0]);
 const baseline=comparable[0]||null;
 let route: {sourceId:string;merchant:string;price:number;face:number;cost:number;total:number;delta:number;assetId:string}|null=null;
 if(baseline){for(const x of comparable)for(const a of live){if(!merchantMatch(a.merchant,x.source.url)||a.face>x.prices[0])continue;const total=x.prices[0]-a.face+a.cost;const delta=baseline.prices[0]-total;if(delta>0&&(!route||total<route.total))route={sourceId:x.source.id,merchant:a.merchant,price:x.prices[0],face:a.face,cost:a.cost,total,delta,assetId:a.id}}}
 const baselineHint=baseline?{sourceId:baseline.source.id,price:baseline.prices[0]}:null;
 return {ranked:current,opportunities:out.sort((a,b)=>b.priority-a.priority),budget,baselineHint,route,comparableCount:comparable.length};
}
export function discover(goals:Goal[],runs:Run[],sources:Source[],assets:Resource[],now=Date.now()){
 const out=goals.filter(g=>g.state==='active'&&Date.parse(g.expires_at)>now).flatMap(g=>analyze(g,runs,sources,assets,now).opportunities);
 for(const a of assets){const days=Math.ceil((Date.parse(a.expires_at)-now)/86400000);if(days>0&&days<=14)out.push({id:'expiry-'+a.id,kind:'expiry',title:'שובר '+a.merchant+' מתקרב לתפוגה',detail:'נותרו '+days+' ימים. בדוק אם מתאים לקנייה שכבר תכננת; אין צורך לקנות רק בגלל שובר.',priority:95-days,assetId:a.id})}
 return out.sort((a,b)=>b.priority-a.priority).slice(0,12);
}
