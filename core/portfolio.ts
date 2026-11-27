import {compareVerified,type SavedOffer,type SavedCheck,type SavedAsset} from './verified.ts';
import {safeUrl} from './value.ts';
import {voucherMatches} from './verified.ts';
export type PlanGoal={id:string;query:string;requirements:string;budget:number|null;target_price?:number|null;state:string;expires_at:string};
export type PlanChoice={goalId:string;label:string;offerId:string;merchant:string;url:string;assetId:string|null;assetName:string|null;baseline:number;total:number;delta:number};
type State={total:number;choices:PlanChoice[];mask:number};
const fresh=(o:SavedOffer,now:number)=>Number.isFinite(Date.parse(o.checked_at))&&Date.parse(o.checked_at)<=now&&now-Date.parse(o.checked_at)<86400000&&Number.isSafeInteger(o.price)&&o.price>0&&Number.isSafeInteger(o.shipping)&&o.shipping>=0&&safeUrl(o.url);
const eligible=(a:SavedAsset,now:number)=>!a.used_at&&Number.isFinite(Date.parse(a.expires_at))&&Date.parse(a.expires_at)>now&&Number.isSafeInteger(a.face)&&Number.isSafeInteger(a.cost)&&a.face>a.cost&&a.cost>=0&&safeUrl(a.terms_url);
function solve(groups:PlanChoice[][],assetIds:string[],budget:number,allowVouchers:boolean){
 let states=new Map<string,State>([['0:0',{total:0,choices:[],mask:0}]]);
 for(const group of groups){const next=new Map(states);for(const st of states.values())for(const c of group){if(!allowVouchers&&c.assetId)continue;const index=c.assetId?assetIds.indexOf(c.assetId):-1;if(c.assetId&&index<0)continue;const bit=index<0?0:1<<index;if(st.mask&bit)continue;const mask=st.mask|bit,total=st.total+c.total,choices=[...st.choices,c],key=mask+':'+choices.length;const old=next.get(key);if(!old||total<old.total)next.set(key,{mask,total,choices})}states=next}
 const all=[...states.values()];const best=all.filter(s=>s.total<=budget).sort((a,b)=>b.choices.length-a.choices.length||a.total-b.total||a.mask-b.mask)[0];const frontier=new Map<number,number>();for(const s of all){const n=s.choices.length;frontier.set(n,Math.min(frontier.get(n)??Infinity,s.total))}return {best,frontier};
}
export function buildPlan(goals:PlanGoal[],offers:SavedOffer[],checks:SavedCheck[],assets:SavedAsset[],budget:number,now=Date.now()){
 const active=goals.filter(g=>g.state==='active'&&Date.parse(g.expires_at)>now).slice(0,12);
 const usable=assets.filter(a=>eligible(a,now)).sort((a,b)=>(b.face-b.cost)-(a.face-a.cost)).slice(0,8);
 const groups:PlanChoice[][]=[];const missing:PlanGoal[]=[];const blocked:PlanGoal[]=[];let known=0;
 for(const g of active){
 const rows=offers.filter(o=>o.intent_id===g.id&&o.product===g.query&&(o.requirements||'')===(g.requirements||'')&&fresh(o,now));
 if(!rows.length){missing.push(g);continue}
 const ordinary=compareVerified(g.query,rows,[],[],now);if(!ordinary.baseline){missing.push(g);continue}
 known++;const baseline=ordinary.baseline.price+ordinary.baseline.shipping;
 const cap=Math.min(g.budget??Infinity,g.target_price??Infinity);
 const choices:PlanChoice[]=[];
 const add=(o:SavedOffer,a:SavedAsset|null,total:number)=>{if(total>cap||total<=0)return;choices.push({goalId:g.id,label:g.query,offerId:o.id,merchant:o.merchant,url:o.url,assetId:a?.id??null,assetName:a?.merchant??null,baseline,total,delta:baseline-total})};
 for(const o of rows){
 const total=o.price+o.shipping;add(o,null,total);
 for(const a of usable){if(a.face>o.price||!voucherMatches(a,o.merchant,o.url))continue;
 if(!checks.some(c=>c.offer_id===o.id&&c.asset_id===a.id&&Date.parse(c.checked_at)>=Date.parse(o.checked_at)&&Date.parse(c.checked_at)<=now&&now-Date.parse(c.checked_at)<86400000))continue;
 add(o,a,total-a.face+a.cost);
 }}
 const dedup=new Map<string,PlanChoice>();for(const c of choices){const k=c.assetId||'ordinary';const old=dedup.get(k);if(!old||c.total<old.total)dedup.set(k,c)}
 if(!dedup.size)blocked.push(g);groups.push([...dedup.values()]);
 }
 const limit=Number.isSafeInteger(budget)&&budget>=0?budget:0;const ids=usable.map(a=>a.id);
 const solved=solve(groups,ids,limit,true),ordinarySolved=solve(groups,ids,limit,false);const plan=solved.best,ordinary=ordinarySolved.best;const nextCost=solved.frontier.get(plan.choices.length+1)??null;
 const sameGoalBaseline=plan.choices.reduce((n,c)=>n+c.baseline,0);
 return {plan,ordinary,known,missing,blocked,nextCost,nextGap:nextCost===null?null:Math.max(0,nextCost-limit),frontier:[...solved.frontier].sort((a,b)=>a[0]-b[0]),active:active.length,remaining:limit-plan.total,extraGoals:plan.choices.length-ordinary.choices.length,delta:sameGoalBaseline-plan.total,sameGoalBaseline,limited:goals.filter(g=>g.state==='active'&&Date.parse(g.expires_at)>now).length>12||assets.filter(a=>eligible(a,now)).length>8};
}
