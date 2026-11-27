import {compareVerified,type SavedOffer,type SavedCheck,type SavedAsset} from './verified.ts';
export type RadarGoal={id:string;query:string;requirements:string;budget:number|null;target_price?:number|null;state:string;watch:boolean;expires_at:string};
export type Allocation={goalId:string;label:string;assetId:string;voucher:string;merchant:string;url:string;baseline:number;net:number;delta:number};
export function allocateVouchers(goals:RadarGoal[],offers:SavedOffer[],checks:SavedCheck[],assets:SavedAsset[],now=Date.now()){
 const active=goals.filter(g=>g.state==='active'&&Date.parse(g.expires_at)>now).slice(0,12);
 const usable=assets.filter(a=>!a.used_at&&Date.parse(a.expires_at)>now&&a.face>a.cost).slice(0,8);
 const candidates=active.map(g=>{
  const rows=offers.filter(o=>o.intent_id===g.id&&(o.requirements||'')===(g.requirements||''));
  return usable.flatMap((a,index)=>{const r=compareVerified(g.query,rows,checks,[a],now);
   if(!r.best||!r.baseline||!r.best.voucher||!r.delta||r.delta<=0||(g.budget!==null&&r.best.total>g.budget))return [];
   const route:Allocation={goalId:g.id,label:g.query,assetId:a.id,voucher:a.merchant,merchant:r.best.offer.merchant,url:r.best.offer.url,baseline:r.baseline.price+r.baseline.shipping,net:r.best.total,delta:r.delta};
   return [{index,route}];
  })
 });
 let states=new Map<number,{delta:number;routes:Allocation[]}>([[0,{delta:0,routes:[]}]]);
 for(const options of candidates){const next=new Map(states);for(const [mask,state] of states)for(const o of options){const bit=1<<o.index;if(mask&bit)continue;const delta=state.delta+o.route.delta;const old=next.get(mask|bit);if(!old||old.delta<delta)next.set(mask|bit,{delta,routes:[...state.routes,o.route]})}states=next}
 return [...states.values()].sort((a,b)=>b.delta-a.delta)[0]||{delta:0,routes:[]};
}
export function targetGap(price:number|null,target:number|null){if(price===null||target===null||price<=0||target<=0)return null;return {gap:Math.max(0,price-target),reached:price<=target,progress:Math.min(100,Math.round(target/price*100))}}
