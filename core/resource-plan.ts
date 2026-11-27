import {merchantMatch} from './intelligence.ts';
import {retailerDomains} from './trust.ts';
import {safeUrl} from './value.ts';
import type {SavedAsset} from './verified.ts';
export function voucherTargets(assets:SavedAsset[],now=Date.now()){
 const result:{assetId:string;name:string;domains:string[];face:number;cost:number;terms:string}[]=[];
 for(const a of assets){if(a.used_at||Date.parse(a.expires_at)<=now||a.face<=a.cost||!safeUrl(a.terms_url))continue;
 const names=[a.merchant,...(a.eligible_merchants||'').split(/[;,\n]+/)].map(n=>n.trim()).filter(Boolean);
 const domains=retailerDomains.filter(d=>names.some(n=>merchantMatch(n,'https://'+d)));
 if(domains.length)result.push({assetId:a.id,name:a.merchant,domains,face:a.face,cost:a.cost,terms:a.terms_url});
 }
 return result.sort((a,b)=>(b.face-b.cost)-(a.face-a.cost));
}
export function maxOfferPrice(target:number,face:number,cost:number,delivery:number=0){
 if(!Number.isSafeInteger(target)||!Number.isSafeInteger(face)||!Number.isSafeInteger(cost)||!Number.isSafeInteger(delivery)||target<=0||cost<0||face<=cost||delivery<0)return null;
 const max=target+face-cost-delivery;
 return max>=face?max:null;
}
