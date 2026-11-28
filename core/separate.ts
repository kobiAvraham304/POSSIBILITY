import {buildPlan, type PlanGoal} from './portfolio.ts';
import type {SavedAsset, SavedCheck, SavedOffer} from './verified.ts';
import {quoteDecision,type DealRequest,type DealQuote} from './create.ts';
export function basketAlternatives(ids:string[],goals:PlanGoal[],offers:SavedOffer[],checks:SavedCheck[],assets:SavedAsset[],now=Date.now()){
 const selected=goals.filter(g=>ids.includes(g.id)&&g.state==='active'&&Date.parse(g.expires_at)>now);
 if(!ids.length||ids.length>4||new Set(ids).size!==ids.length||selected.length!==ids.length)return null;
 const uncapped=selected.map(g=>({...g,target_price:null,budget:null}));
 const result=buildPlan(uncapped,offers,checks,assets,Number.MAX_SAFE_INTEGER,now);
 if(result.plan.choices.length!==ids.length||result.ordinary.choices.length!==ids.length)return null;
 return {personal:result.plan,ordinary:result.ordinary,limited:result.limited};
}
export function separatePurchase(ids:string[],goals:PlanGoal[],offers:SavedOffer[],checks:SavedCheck[],assets:SavedAsset[],now=Date.now()){
 return basketAlternatives(ids,goals,offers,checks,assets,now)?.personal??null;
}
export function decideBasket(r:DealRequest,q:DealQuote,alternatives:NonNullable<ReturnType<typeof basketAlternatives>>,confirmed:boolean,now=Date.now()){
 if(!confirmed||q.user_id!==r.user_id||!quoteDecision(r,q,now))return null;
 const exact=(choices:{goalId:string}[])=>choices.length===r.goal_ids.length&&new Set(choices.map(c=>c.goalId)).size===r.goal_ids.length&&r.goal_ids.every(id=>choices.some(c=>c.goalId===id));
 if(!exact(alternatives.personal.choices)||!exact(alternatives.ordinary.choices))return null;
 const personal=alternatives.personal.total,ordinary=alternatives.ordinary.total;
 const best=Math.min(personal,q.total);const winner=q.total<personal?'supplier':q.total>personal?'personal':'tie';
 return {winner,best,ordinary,personal,supplier:q.total,benefit:ordinary-best,spread:Math.abs(personal-q.total),targetGap:r.private_target===null?null:Math.max(0,best-r.private_target),supplierThreshold:personal,limited:alternatives.limited};
}
