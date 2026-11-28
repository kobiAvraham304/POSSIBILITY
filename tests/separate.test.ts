import test from 'node:test';
import assert from 'node:assert/strict';
import {separatePurchase} from '../core/separate.ts';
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
