import test from 'node:test';
import assert from 'node:assert/strict';
import {separatePurchase,basketAlternatives,decideBasket} from '../core/separate.ts';
const now = Date.UTC(2026,10,28);
const date = (offset:number)=>new Date(now+offset).toISOString();
const goals = ['a','b'].map(id=>({id,query:id,requirements:'',state:'active',expires_at:date(86400000),budget:500,target_price:null}));
const offers = goals.map(g=>({id:g.id,intent_id:g.id,product:g.query,merchant:'shop',price:10000,shipping:500,url:'https://shop.co.il/item',checked_at:date(-6000)}));
const asset = {id:'one',merchant:'shop',face:4000,cost:2500,terms_url:'https://shop.co.il/terms',expires_at:date(100000)};
const checks = goals.map(g=>({offer_id:g.id,asset_id:asset.id,checked_at:date(-3000)}));
test('complete basket counts one voucher once, includes delivery and voucher cost even above target',()=>{
 const plan=separatePurchase(['a','b'],goals,offers,checks,[asset],now);
 assert.equal(plan?.total,19500);
 assert.equal(plan?.choices.filter(c=>c.assetId).length,1);
});
test('partial, expired and changed-spec baskets cannot compete against a whole quote',()=>{
 for(const rows of [offers.slice(1),offers.map(o=>({...o,checked_at:date(-86400001)})),offers.map(o=>({...o,requirements:'changed'}))])
   assert.equal(separatePurchase(['a','b'],goals,rows,checks,[asset],now),null);
});

test('compare three paths only after equivalent terms are confirmed',()=>{const a=basketAlternatives(['a','b'],goals,offers,checks,[asset],now)!;assert.equal(a.ordinary.total,21000);assert.equal(a.personal.total,19500);const r={id:'r',user_id:'u',goal_ids:['a','b'],brief:'items',private_target:18500,baseline:21000,state:'open',created_at:date(-1000),expires_at:date(100000)};const q={id:'q',request_id:'r',user_id:'u',seller:'shop',url:'https://shop.co.il/quote',total:19000,terms:'both items',valid_until:date(100000),created_at:date(-1000)};assert.equal(decideBasket(r,q,a,false,now),null);const d=decideBasket(r,q,a,true,now)!;assert.equal(d.winner,'supplier');assert.equal(d.benefit,2000);assert.equal(d.targetGap,500);assert.equal(decideBasket(r,{...q,total:20000},a,true,now)?.winner,'personal');assert.equal(decideBasket(r,{...q,user_id:'other'},a,true,now),null);assert.equal(decideBasket(r,q,a,true,now+100001),null)});
