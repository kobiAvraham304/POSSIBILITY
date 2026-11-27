import webpush from 'web-push';
import {createECDH} from 'node:crypto';
import {db} from './db.ts';
import {allowedPushEndpoint} from '../../core/push-policy.ts';
type Client=ReturnType<typeof db>;
type Sub={endpoint:string;p256dh:string;auth_key:string};
export async function pushKeys(client:Client,create=false){
 const current=await client.from('push_config').select('public_key,private_key').eq('id',1).maybeSingle();if(current.error){console.error('push_config_read',current.error.code);throw Error('push_config_read')}if(current.data)return current.data;if(!create)return null;
 const ecdh=createECDH('prime256v1');ecdh.generateKeys();const privateBytes=ecdh.getPrivateKey();const padded=Buffer.concat([Buffer.alloc(Math.max(0,32-privateBytes.length)),privateBytes]);const k={publicKey:ecdh.getPublicKey().toString('base64url'),privateKey:padded.toString('base64url')};const saved=await client.from('push_config').upsert({id:1,public_key:k.publicKey,private_key:k.privateKey},{onConflict:'id',ignoreDuplicates:true});if(saved.error){console.error('push_config_write',saved.error.code);throw Error('push_config_write')}
 const r=await client.from('push_config').select('public_key,private_key').eq('id',1).single();if(r.error||!r.data)throw Error('push_config_read');return r.data;
}
export async function sendPush(client:Client,sub:Sub,test=false){
 if(!allowedPushEndpoint(sub.endpoint))throw Error('push_endpoint');
 const k=await pushKeys(client);if(!k)throw Error('push_not_ready');
 return webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth_key}},JSON.stringify({title:'POSSIBILITY',body:test?'ההתראות שלך מוכנות.':'נמצאה אפשרות חדשה שעומדת בתנאים שלך. פתח את המערכת לפרטים.',tag:test?'possibility-test':'possibility-update'}),{TTL:3600,timeout:3500,vapidDetails:{subject:'https://possibility-app.netlify.app',publicKey:k.public_key,privateKey:k.private_key}});
}
export async function deliverPush(client:Client){
 const claims=await client.rpc('claim_push_deliveries');if(claims.error)throw Error('push_claim_failed');
 await Promise.all((claims.data||[]).map(async(row:any)=>{let status='sent';try{await sendPush(client,row)}catch(e){status='failed';const code=(e as {statusCode?:number}).statusCode;if(code===404||code===410){await client.from('push_subscriptions').delete().eq('id',row.subscription_id);return}}await client.from('push_deliveries').update({status}).eq('notification_id',row.notification_id).eq('subscription_id',row.subscription_id)}));
}
