import {safeUrl} from './value.ts';
export const requestFields='id,user_id,goal_ids,brief,private_target,baseline,state,created_at,expires_at';
export type DealRequest={id:string;user_id:string;goal_ids:string[];brief:string;private_target:number|null;baseline:number|null;state:string;created_at:string;expires_at:string};
export type DealQuote={id:string;request_id:string;user_id:string;seller:string;url:string;total:number;terms:string;valid_until:string;created_at:string};
export const tokenOK=(s:unknown):s is string=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
export const uuidOK=(s:unknown):s is string=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export const safeText=(v:unknown,min:number,max:number):v is string=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
export function containsContact(s:string){return /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+972[- ]?|0)[2-9]\d?(?:[- ]?\d){7,8}|https?:\/\//i.test(s)}
export function validBrief(s:unknown):s is string{return safeText(s,8,600)&&!containsContact(s)}
export function validQuoteUrl(s:unknown):s is string{if(typeof s!=='string'||s.length>500||!safeUrl(s))return false;const u=new URL(s);return !u.port&&!u.hash&&u.hostname.includes('.')&&!/^(?:\d|localhost\b)/i.test(u.hostname)&&!/\.(?:local|internal|test|invalid)$/i.test(u.hostname)}
export function moneyInput(v:string,max=200000000){if(!v.trim()||!/^\d+(?:\.\d{1,2})?$/.test(v.trim()))return null;const n=Math.round(Number(v)*100);return Number.isSafeInteger(n)&&n>0&&n<=max?n:null}
export function quoteDecision(r:DealRequest,q:DealQuote,now=Date.now()){if(q.request_id!==r.id||!Number.isSafeInteger(q.total)||q.total<=0||!validQuoteUrl(q.url)||!Number.isFinite(Date.parse(q.valid_until))||!Number.isFinite(Date.parse(r.expires_at))||Date.parse(q.valid_until)<=now||Date.parse(r.expires_at)<=now||r.state!=='open')return null;return {gap:r.private_target===null?null:Math.max(0,q.total-r.private_target),within:r.private_target===null?null:q.total<=r.private_target,delta:r.baseline===null?null:r.baseline-q.total}}

export function privateTargetHint(goals:{budget?:number|null;target_price?:number|null}[]){if(!goals.length||goals.length>4)return null;let n=0;for(const g of goals){const c=Math.min(g.budget??Infinity,g.target_price??Infinity);if(!Number.isSafeInteger(c)||c<=0)return null;n+=c}return n<=200000000?n:null}
