// All amounts in integer agorot; no floating-point currency arithmetic.
export type Offer={id:string;product:string;merchant:string;price:number;shipping:number;currency:'ILS';url:string;checkedAt:string;expiresAt:string;confirmed:boolean};
export type Voucher={id:string;merchant:string;face:number;cost:number;expiresAt:string;eligibility:'confirmed'|'unknown'|'excluded';termsUrl:string};
export function safeUrl(s:string):boolean{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
const money=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=100000000;
const fresh=(date:string,now:number)=>Number.isFinite(Date.parse(date))&&Date.parse(date)>now;
export function compile(offers:Offer[], vouchers:Voucher[], product:string,now=Date.now()){
 const valid=offers.filter(o=>o.confirmed&&o.currency==='ILS'&&o.product.trim().toLowerCase()===product.trim().toLowerCase()&&money(o.price)&&money(o.shipping)&&safeUrl(o.url)&&fresh(o.expiresAt,now)&&Number.isFinite(Date.parse(o.checkedAt))&&Date.parse(o.checkedAt)<=now&&now-Date.parse(o.checkedAt)<=86400000).sort((a,b)=>a.price+a.shipping-b.price-b.shipping);
 if(!valid.length)return {status:'missing_baseline' as const,baseline:null,best:null,delta:null,missing:['יש לאשר מחיר עדכני, דגם זהה ומשלוח.']};
 const baseline=valid[0];let best={offer:baseline,voucher:null as Voucher|null,total:baseline.price+baseline.shipping};const missing:string[]=[];
 for(const o of valid)for(const v of vouchers){if(v.merchant.trim().toLowerCase()!==o.merchant.trim().toLowerCase())continue;if(v.eligibility==='unknown'){missing.push('נדרש לאשר זכאות ותנאי מימוש: '+v.id);continue}if(v.eligibility!=='confirmed'||!fresh(v.expiresAt,now)||!safeUrl(v.termsUrl)||!money(v.face)||!money(v.cost)||v.face>o.price||v.cost>v.face)continue;const total=o.price+o.shipping-v.face+v.cost;if(total<best.total)best={offer:o,voucher:v,total};}
 const delta=baseline.price+baseline.shipping-best.total;return {status:delta>0?'better' as const:'no_advantage' as const,baseline,best,delta,missing:[...new Set(missing)]};
}
