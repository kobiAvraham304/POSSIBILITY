import {compile,safeUrl,type Offer,type Voucher} from './value.ts';import {merchantMatch,sourceDomain} from './intelligence.ts';
export type SavedOffer={id:string;intent_id:string;product:string;requirements?:string;merchant:string;price:number;shipping:number;url:string;checked_at:string};
export type SavedCheck={offer_id:string;asset_id:string;checked_at:string};
export type SavedAsset={id:string;merchant:string;face:number;cost:number;terms_url:string;expires_at:string;eligible_merchants?:string;restrictions?:string;used_at?:string|null};
export const dayMs=86400000;
export function voucherMatches(a:SavedAsset,merchant:string,url:string){if(a.used_at||!safeUrl(url))return false;const shops=[a.merchant,...(a.eligible_merchants||'').split(/[;,\n]+/)].map(s=>s.trim()).filter(Boolean);return shops.some(s=>s.toLowerCase()===merchant.trim().toLowerCase()||merchantMatch(s,url)||s.toLowerCase()===sourceDomain(url))}
export function compareVerified(product:string,rows:SavedOffer[],checks:SavedCheck[],assets:SavedAsset[],now=Date.now()){
 const offers:Offer[]=rows.filter(o=>Number.isFinite(Date.parse(o.checked_at))).map(o=>({id:o.id,product:o.product,merchant:o.merchant,price:o.price,shipping:o.shipping,url:o.url,currency:'ILS',checkedAt:o.checked_at,expiresAt:new Date(Date.parse(o.checked_at)+dayMs).toISOString(),confirmed:true}));
 const normal=compile(offers,[],product,now);if(!normal.baseline||!normal.best)return {baseline:null,best:null,delta:null,validCount:0};
 const baseline=normal.baseline;let best=normal.best;
 const valid=offers.filter(o=>compile([o],[],product,now).baseline!==null);
 for(const o of valid)for(const a of assets){
 const approved=checks.find(c=>c.offer_id===o.id&&c.asset_id===a.id&&Date.parse(c.checked_at)>=Date.parse(o.checkedAt)&&Date.parse(c.checked_at)<=now&&now-Date.parse(c.checked_at)<dayMs);
 if(!approved||!voucherMatches(a,o.merchant,o.url))continue;
 const v:Voucher={id:a.id,merchant:o.merchant,face:a.face,cost:a.cost,termsUrl:a.terms_url,expiresAt:a.expires_at,eligibility:'confirmed'};
 const candidate=compile([o],[v],product,now).best;
 if(candidate&&candidate.total<best.total)best=candidate;
 }
 return {baseline,best,delta:baseline.price+baseline.shipping-best.total,validCount:valid.length};
}
export function canCheck(offer:SavedOffer,a:SavedAsset,product:string,now=Date.now()){
 return offer.product===product&&voucherMatches(a,offer.merchant,offer.url)&&Date.parse(offer.checked_at)<=now&&now-Date.parse(offer.checked_at)<dayMs&&Date.parse(a.expires_at)>now&&a.face<=offer.price&&a.face>a.cost&&safeUrl(a.terms_url);
}
